//orgRoutes.js
import express from "express";
import { Organization } from "../models/mysql/Organization.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const { name, registration_no, address, contact_email } = req.body;

        if (!name || !contact_email) {
            return res.status(400).json({ message: "Name and contact email are required" });
        }

        if (registration_no) {
            const existing = await Organization.findOne({ where: { registration_no } });
            if (existing) return res.status(400).json({ message: "Organization with this registration number already exists" });
        }

        const org = await Organization.create({
            name,
            registration_no,
            address,
            contact_email,
            officer_id: req.user.id 
        });

        res.status(201).json(org);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/", protectRoute, authorizeRoles("donor", "ngo_officer"), async (req, res) => {
    try {
        const orgs = await Organization.findAll({
            include: [{ association: "officer", attributes: ["id", "username", "email"] }]
        });
        res.json(orgs);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/:id", protectRoute, authorizeRoles("donor", "ngo_officer"), async (req, res) => {
    try {
        const org = await Organization.findByPk(req.params.id, {
            include: [{ association: "officer", attributes: ["id", "username", "email"] }]
        });
        if (!org) return res.status(404).json({ message: "Organization not found" });
        res.json(org);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.put("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const org = await Organization.findByPk(req.params.id);
        if (!org) return res.status(404).json({ message: "Organization not found" });

        if (org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You do not have permission to update this organization" });
        }

        const { name, registration_no, address, contact_email } = req.body;

        if (!name || !contact_email) {
            return res.status(400).json({ message: "Name and contact email are required" });
        }

        await org.update({ name, registration_no, address, contact_email });
        res.json(org);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.delete("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const org = await Organization.findByPk(req.params.id);
        if (!org) return res.status(404).json({ message: "Organization not found" });

        if (org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You do not have permission to delete this organization" });
        }

        await org.destroy();
        res.json({ message: "Organization deleted successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
