//projectRoutes.js

import express from "express";
import { Project } from "../models/mysql/Project.js";
import { Organization } from "../models/mysql/Organization.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const { organization_id, title, description, target_amount, start_date, end_date } = req.body;

        if (!organization_id || !title || !target_amount || !start_date || !end_date) {
            return res.status(400).json({ message: "All required fields must be provided" });
        }

        const org = await Organization.findByPk(organization_id);
        if (!org) return res.status(404).json({ message: "Organization not found" });

        if (org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You can only create projects for your organization" });
        }

        const project = await Project.create({
            organization_id,
            title,
            description,
            target_amount,
            start_date,
            end_date,
            status: "planned"
        });

        res.status(201).json(project);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/", protectRoute, authorizeRoles("donor", "ngo_officer"), async (req, res) => {
    try {
        const projects = await Project.findAll({
            include: [{ model: Organization, as: "organization", attributes: ["id", "name"] }]
        });
        res.json(projects);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.get("/:id", protectRoute, authorizeRoles("donor", "ngo_officer"), async (req, res) => {
    try {
        const project = await Project.findByPk(req.params.id, {
            include: [{ model: Organization, as: "organization", attributes: ["id", "name"] }]
        });
        if (!project) return res.status(404).json({ message: "Project not found" });
        res.json(project);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.put("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const project = await Project.findByPk(req.params.id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const org = await Organization.findByPk(project.organization_id);
        if (org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You can only update projects in your organization" });
        }

        const { title, description, target_amount, start_date, end_date, status } = req.body;

        const allowedStatuses = ["planned", "active", "completed"];
        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({ message: "Invalid project status" });
        }

        await project.update({ title, description, target_amount, start_date, end_date, status });
        res.json(project);

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

router.delete("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
    try {
        const project = await Project.findByPk(req.params.id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        const org = await Organization.findByPk(project.organization_id);
        if (org.officer_id !== req.user.id) {
            return res.status(403).json({ message: "You can only delete projects in your organization" });
        }

        await project.destroy();
        res.json({ message: "Project deleted successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
});

export default router;
