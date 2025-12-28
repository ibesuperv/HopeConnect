// receiptRoutes.js
import express from "express";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { upload } from "../lib/multer.js";
import { Receipt } from "../models/mongo/Receipt.js";

const router = express.Router();


router.post("/:disbursement_id", protectRoute, authorizeRoles("ngo_officer"), upload.array("images", 5), async (req, res) => {
    try {
        const { disbursement_id } = req.params;

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ message: "At least one receipt image is required" });
        }

        const imageUrls = req.files.map(file => file.path); 

        const receipt = await Receipt.create({
            disbursement_id,
            images: imageUrls
        });

        res.status(201).json({ message: "Receipts uploaded successfully", receipt });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
