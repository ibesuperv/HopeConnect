import express from "express";
import crypto from "crypto";
import fs from "fs";
import { ethers } from "ethers";
import { sequelize } from "../lib/mysql.js";
import { Disbursement } from "../models/mysql/Disbursement.js";
import { Project } from "../models/mysql/Project.js";
import { Donation } from "../models/mysql/Donation.js";
import { Organization } from "../models/mysql/Organization.js";
import { Receipt } from "../models/mongo/Receipt.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { upload } from "../lib/multer.js";
import {
    getDonationStatusOnChain,
    disburseDonationOnChain,
    anchorReceiptHashOnChain,
    getReceiptHashOnChain
} from "../lib/blockchain.js";
import { logAudit } from "../lib/audit.js";
import { logBlockchainEvent } from "../lib/blockchainEvents.js";

const router = express.Router();

// Helper to ensure consistent amount formatting for hashing (e.g. 75000 -> "75000.00")
const formatAmountForHash = (amt) => Number(amt).toFixed(2);

router.post(
    "/",
    protectRoute,
    authorizeRoles("ngo_officer"),
    upload.array("images", 5),
    async (req, res) => {
        const transaction = await sequelize.transaction();
        try {
            const { project_id, amount, description } = req.body;

            if (!project_id || Number(amount) <= 0) {
                await transaction.rollback();
                return res.status(400).json({ message: "Invalid project or amount" });
            }

            if (!req.files?.length) {
                await transaction.rollback();
                return res.status(400).json({ message: "Receipts required" });
            }

            const project = await Project.findByPk(project_id, { transaction });
            if (!project) {
                await transaction.rollback();
                return res.status(404).json({ message: "Project not found" });
            }

            const org = await Organization.findByPk(project.organization_id, { transaction });
            if (!org || org.officer_id !== req.user.id) {
                await transaction.rollback();
                return res.status(403).json({ message: "Unauthorized" });
            }

            // Fetch only donations that have NOT been disbursed yet (disbursement_id is null)
            const verifiedDonations = await Donation.findAll({
                where: { project_id, status: "verified" },
                lock: transaction.LOCK.UPDATE,
                transaction
            });

            const availableFunds = verifiedDonations.reduce(
                (sum, d) => sum + (Number(d.amount) - Number(d.used_amount || 0)),
                0
            );

            // Note: We do NOT subtract totalDisbursed here because verifiedDonations 
            // only includes funds that haven't been used yet.

            if (Number(amount) > availableFunds) {
                await transaction.rollback();
                return res.status(400).json({
                    message: `Insufficient verified funds. Available: ${availableFunds}, Requested: ${amount}`
                });
            }

            // Calculate previous disbursements just for the record/calculation of remaining
            const totalDisbursedPreviously =
                (await Disbursement.sum("amount", { where: { project_id }, transaction })) || 0;

            const disbursement = await Disbursement.create(
                {
                    project_id,
                    amount,
                    remaining_amount: availableFunds - Number(amount), // Remaining in this batch context
                    description,
                    organization_id: org.id,
                    status: "created"
                },
                { transaction }
            );

            let remaining = Number(amount);

            for (const donation of verifiedDonations) {
                if (remaining <= 0) break;

                const chainStatus = await getDonationStatusOnChain(donation.id);
                if (Number(chainStatus) !== 1) continue;

                const available = Number(donation.amount) - Number(donation.used_amount || 0);
                if (available <= 0) continue;

                const consume = Math.min(available, remaining);

                await donation.update(
                    { used_amount: Number(donation.used_amount || 0) + consume },
                    { transaction }
                );

                remaining -= consume;
            }


            const imageUrls = req.files.map(f => f.path);

            const imageHashes = req.files.map(f =>
                crypto
                    .createHash("sha256")
                    .update(
                        `${f.originalname}|${f.size}|${f.path}`
                    )
                    .digest("hex")
            );

            // Create a composite hash of Images AND Amount
            // This binds the financial value to the receipts on-chain
            const dataToHash = imageHashes.join("") + "|" + formatAmountForHash(amount);
            
            const receiptHashRoot = ethers.keccak256(
                ethers.toUtf8Bytes(dataToHash)
            );


            const receipt = await Receipt.create({
                disbursement_id: disbursement.id,
                images: imageUrls,
                image_hashes: imageHashes
            });

            const receiptTx = await anchorReceiptHashOnChain(
                disbursement.id,
                receiptHashRoot
            );

            await disbursement.update(
                {
                    status: "onchain",
                    onchain_tx: receiptTx.transactionHash,
                    receipt_hash_root: receiptHashRoot
                },
                { transaction }
            );

            await logBlockchainEvent({
                entity_type: "disbursement",
                entity_id: disbursement.id,
                action: "RECEIPT_HASH_ANCHORED",
                tx_hash: receiptTx.transactionHash,
                block_number: receiptTx.blockNumber,
                payload: { receipt_hash_root: receiptHashRoot }
            });

            await logAudit({
                actor: req.user,
                action: "DISBURSEMENT_CREATED",
                entity_type: "disbursement",
                entity_id: disbursement.id,
                after: disbursement.toJSON(),
                req
            });

            await transaction.commit();
            res.status(201).json({ disbursement, receipt });
        } catch (error) {
            await transaction.rollback();
            console.error("Disbursement Creation Error:", error);
            res.status(500).json({ message: error.message });
        }
    }
);
router.get("/:id", protectRoute, async (req, res) => {
    const disbursement = await Disbursement.findByPk(req.params.id);

    if (!disbursement) {
        return res.status(404).json({ message: "Disbursement not found" });
    }

    const receipt = await Receipt.findOne({
        disbursement_id: disbursement.id
    });

    res.json({
        ...disbursement.toJSON(),
        receipt
    });
});

router.get("/:id/verify", protectRoute, async (req, res) => {
    const d = await Disbursement.findByPk(req.params.id);
    if (!d) return res.status(404).json({ message: "Not found" });

    let anchored = false;
    let onchainHash = null;
    let anchoredAt = null;

    try {
        const result = await getReceiptHashOnChain(d.id);
        anchored = true;
        onchainHash = result.hashRoot;
        anchoredAt = result.timestamp.toString();
    } catch { }

    // Recompute Hash from CURRENT Database state
    let currentDbHash = null;
    try {
        const r = await Receipt.findOne({ disbursement_id: d.id });
        if (r && r.image_hashes) {
            const dataToHash = r.image_hashes.join("") + "|" + formatAmountForHash(d.amount);
            currentDbHash = ethers.keccak256(ethers.toUtf8Bytes(dataToHash));
        }
    } catch(e) {
        console.error("Failed to recompute hash", e);
    }

    res.json({
        disbursement_id: d.id,
        receipt_integrity: await Receipt.exists({ disbursement_id: d.id })
            ? "verified"
            : "missing",
        anchored_on_chain: anchored,
        blockchain_tx: d.onchain_tx,
        onchain_hash: onchainHash,
        anchored_at: anchoredAt,
        current_db_hash: currentDbHash // Send the recomputed hash to frontend
    });
});


router.get("/:id/blockchain", protectRoute, async (req, res) => {
    const d = await Disbursement.findByPk(req.params.id);
    if (!d) return res.status(404).json({ message: "Not found" });

    let anchored = false;

    try {
        await getReceiptHashOnChain(d.id);
        anchored = true;
    } catch { }

    res.json({
        disbursement_id: d.id,
        receipt_hash_root: d.receipt_hash_root,
        onchain_tx: d.onchain_tx,
        anchored
    });
});




router.get("/", protectRoute, async (req, res) => {
    try {
        let where = {};

        if (req.user.role === "ngo_officer") {
            const orgs = await Organization.findAll({
                where: { officer_id: req.user.id },
                attributes: ["id"]
            });
            where.organization_id = orgs.map(o => o.id);
        }

        const list = await Disbursement.findAll({ where });
        res.json(list);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.get(
    "/project/:project_id",
    protectRoute,
    authorizeRoles("donor", "ngo_officer"),
    async (req, res) => {
        try {
            const list = await Disbursement.findAll({
                where: { project_id: req.params.project_id }
            });

            const enriched = await Promise.all(
                list.map(async d => ({
                    ...d.toJSON(),
                    receipt: await Receipt.findOne({ disbursement_id: d.id })
                }))
            );

            res.json(enriched);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    }
);


export default router;