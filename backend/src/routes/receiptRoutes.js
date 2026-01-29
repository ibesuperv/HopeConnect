// receiptRoutes.js
import express from "express";
import crypto from "crypto";

import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { upload } from "../lib/multer.js";
import { Receipt } from "../models/mongo/Receipt.js";
import { Disbursement } from "../models/mysql/Disbursement.js";
import { Organization } from "../models/mysql/Organization.js";
import { logAudit } from "../lib/audit.js";

const router = express.Router();

router.post(
    "/:disbursement_id",
    protectRoute,
    authorizeRoles("ngo_officer"),
    upload.array("images", 5),
    async (req, res) => {
        const disbursement = await Disbursement.findByPk(req.params.disbursement_id);
        if (!disbursement) return res.status(404).json({ message: "Disbursement not found" });

        const org = await Organization.findByPk(disbursement.organization_id);
        if (!org || org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        if (disbursement.receipt_hash_root) {
            return res.status(400).json({ message: "Receipts already finalized" });
        }

        if (!req.files?.length) {
            return res.status(400).json({ message: "Receipts required" });
        }

        const imageUrls = req.files.map(f => f.path);
        const imageHashes = req.files.map(f =>
            crypto
                .createHash("sha256")
                .update(`${f.filename}:${f.path}`)
                .digest("hex")
        );


        const receipt = await Receipt.create({
            disbursement_id: disbursement.id,
            images: imageUrls,
            image_hashes: imageHashes
        });

        await logAudit({
            actor: req.user,
            action: "RECEIPTS_UPLOADED",
            entity_type: "disbursement",
            entity_id: disbursement.id,
            after: { images: imageUrls },
            req
        });

        res.status(201).json(receipt);
    }
);

router.get("/:disbursement_id", protectRoute, async (req, res) => {
    const receipt = await Receipt.findOne({
        disbursement_id: req.params.disbursement_id
    });

    if (!receipt) return res.status(404).json({ message: "Receipt not found" });
    res.json(receipt);
});

export default router;
