///donationRoutes.js
import express from "express";
import { Donation } from "../models/mysql/Donation.js";
import { Project } from "../models/mysql/Project.js";
import { Organization } from "../models/mysql/Organization.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();


router.post("/", protectRoute, authorizeRoles("donor"), async (req, res) => {
    try {
        const { project_id, amount, payment_ref } = req.body;

        if (!project_id || !amount) {
            return res.status(400).json({ message: "Project ID and amount are required" });
        }

        const project = await Project.findByPk(project_id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const donation = await Donation.create({
            donor_id: req.user.id,
            project_id,
            organization_id: project.organization_id,
            amount,
            payment_ref,
            status: "pending"
        });

        res.status(201).json(donation);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

// Get donor's donations
router.get("/my-donations", protectRoute, authorizeRoles("donor"), async (req, res) => {
    try {
        const donations = await Donation.findAll({
            where: { donor_id: req.user.id },
            include: [{ model: Project, as: "project", attributes: ["id", "title"] }]
        });
        res.json(donations);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});


router.put("/:id/verify", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const donation = await Donation.findByPk(req.params.id);
        if (!donation) return res.status(404).json({ message: "Donation not found" });

        const org = await Organization.findByPk(donation.organization_id);
        if (!org || org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You can only verify donations for your projects" });
        }

        if (donation.status === "verified") {
            return res.status(400).json({ message: "Donation already verified" });
        }

        await donation.update({ status: "verified" });

        const project = await Project.findByPk(donation.project_id);
        const totalVerified = await Donation.sum("amount", {
            where: { project_id: donation.project_id, status: "verified" }
        });
        await project.update({ collected_amount: totalVerified });

        res.json({ message: "Donation verified successfully", donation });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});


router.get("/project/:project_id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const donations = await Donation.findAll({
            where: { project_id: req.params.project_id },
            include: [{ model: Project, as: "project", attributes: ["title"] }]
        });
        res.json(donations);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
