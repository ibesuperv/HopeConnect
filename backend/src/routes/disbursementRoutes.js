//disbursementRoutes.js
import express from "express";
import { Disbursement } from "../models/mysql/Disbursement.js";
import { Project } from "../models/mysql/Project.js";
import { Donation } from "../models/mysql/Donation.js";
import { Receipt } from "../models/mongo/Receipt.js";
import { Organization } from "../models/mysql/Organization.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { upload } from "../lib/multer.js";

const router = express.Router();

const handleUpload = (req, res, next) => {
    upload.array("images", 5)(req, res, (err) => {
        if (err) {
            return res.status(400).json({ message: "File upload error", error: err.message });
        }
        next();
    });
};

router.post("/", protectRoute, authorizeRoles("ngo_officer"), handleUpload, async (req, res) => {
    try {
        const { project_id, amount, description } = req.body;

        if (!project_id || !amount) {
            return res.status(400).json({ message: "Project ID and amount are required" });
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: "At least one receipt image is required" });
        }

        const project = await Project.findByPk(project_id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const org = await Organization.findByPk(project.organization_id);
        if (!org || org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You can only disburse funds for your projects" });
        }

        const totalVerified = await Donation.sum("amount", { where: { project_id, status: "verified" } }) || 0;
        const totalDisbursed = await Disbursement.sum("amount", { where: { project_id } }) || 0;

        if (amount > (totalVerified - totalDisbursed)) {
            return res.status(400).json({ message: "Insufficient verified funds" });
        }

        const remaining_amount = totalVerified - totalDisbursed - amount;

        const disbursement = await Disbursement.create({
            project_id,
            amount,
            remaining_amount,
            description,
            organization_id: org.id
        });

        const receiptUrls = req.files.map(file => file.path); 
        const receipt = await Receipt.create({ disbursement_id: disbursement.id, images: receiptUrls });

        res.status(201).json({ disbursement, receipt });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

router.get("/project/:project_id", protectRoute, authorizeRoles("donor","ngo_officer"), async (req, res) => {
    try {

        const disbursements = await Disbursement.findAll({
            where: { project_id: req.params.project_id },
        });


        const results = await Promise.all(disbursements.map(async (d) => {
            const receipts = await Receipt.find({ disbursement_id: d.id }).select("images -_id");
            return {
                ...d.toJSON(),
                receipts: receipts.map(r => r.images).flat() 
            };
        }));

        res.json(results);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error", error: error.message });
    }
});


export default router;
