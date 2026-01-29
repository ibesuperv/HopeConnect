// orgRoutes.js
import express from "express";
import { Organization } from "../models/mysql/Organization.js";
import { Project } from "../models/mysql/Project.js";
import { Donation } from "../models/mysql/Donation.js";
import { Disbursement } from "../models/mysql/Disbursement.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { logAudit } from "../lib/audit.js";
import { User } from "../models/mysql/User.js";

const router = express.Router();

router.post("/", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  try {
    const { name, registration_no, address, contact_email } = req.body;

    if (!name || !contact_email) {
      return res.status(400).json({ message: "Name and contact email are required" });
    }

    if (registration_no) {
      const existing = await Organization.findOne({ where: { registration_no } });
      if (existing) {
        return res.status(400).json({ message: "Organization with this registration number already exists" });
      }
    }

    const org = await Organization.create({
      name,
      registration_no,
      address,
      contact_email,
      officer_id: req.user.id
    });

    await logAudit({
      actor: req.user,
      action: "ORGANIZATION_CREATED",
      entity_type: "organization",
      entity_id: org.id,
      after: org.toJSON(),
      req
    });

    res.status(201).json(org);
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/", protectRoute, async (req, res) => {
  try {
    const include = req.user.role === "ngo_officer"
      ? [{ association: "officer", attributes: ["id", "username", "email"] }]
      : [];

    const orgs = await Organization.findAll({ include });
    res.json(orgs);
  } catch {
    res.status(500).json({ message: "Internal server error" });
  }
});

router.get("/my", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  res.json(await Organization.findAll({ where: { officer_id: req.user.id } }));
});

router.get("/:id", protectRoute, async (req, res) => {
  const org = await Organization.findByPk(req.params.id);
  if (!org) return res.status(404).json({ message: "Organization not found" });
  res.json(org);
});

router.get("/:id/projects", protectRoute, async (req, res) => {
  res.json(await Project.findAll({ where: { organization_id: req.params.id } }));
});

router.get("/:id/projects/active", protectRoute, async (req, res) => {
  res.json(await Project.findAll({
    where: { organization_id: req.params.id, status: "active" }
  }));
});

router.get("/:id/summary", protectRoute, async (req, res) => {
  const orgId = req.params.id;

  const totalDonations = Number(
    await Donation.sum("amount", { where: { organization_id: orgId } }) || 0
  );

  const totalDisbursed = Number(
    await Disbursement.sum("amount", { where: { organization_id: orgId } }) || 0
  );

  res.json({
    organization_id: orgId,
    totalDonations,
    totalDisbursed,
    remainingFunds: Math.max(totalDonations - totalDisbursed, 0)
  });
});

router.get("/:id/stats", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  const org = await Organization.findByPk(req.params.id);
  if (!org || org.officer_id !== req.user.id) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  const totalProjects = await Project.count({ where: { organization_id: org.id } });

  const totalDonations = Number(
    await Donation.sum("amount", { where: { organization_id: org.id } }) || 0
  );

  const totalDisbursed = Number(
    await Disbursement.sum("amount", { where: { organization_id: org.id } }) || 0
  );

  res.json({
    organization_id: org.id,
    totalProjects,
    totalDonations,
    totalDisbursed,
    remainingFunds: Math.max(totalDonations - totalDisbursed, 0)
  });
});

router.put("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  const org = await Organization.findByPk(req.params.id);
  if (!org || org.officer_id !== req.user.id) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  if (req.body.registration_no) {
    const existing = await Organization.findOne({
      where: { registration_no: req.body.registration_no }
    });
    if (existing && existing.id !== org.id) {
      return res.status(400).json({ message: "Registration number already in use" });
    }
  }

  const before = org.toJSON();
  await org.update(req.body);

  await logAudit({
    actor: req.user,
    action: "ORGANIZATION_UPDATED",
    entity_type: "organization",
    entity_id: org.id,
    before,
    after: org.toJSON(),
    req
  });

  res.json(org);
});

router.delete("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  const org = await Organization.findByPk(req.params.id);
  if (!org || org.officer_id !== req.user.id) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  const hasProjects = await Project.count({ where: { organization_id: org.id } });
  if (hasProjects > 0) {
    return res.status(400).json({ message: "Cannot delete organization with existing projects" });
  }

  await org.destroy();

  await logAudit({
    actor: req.user,
    action: "ORGANIZATION_DELETED",
    entity_type: "organization",
    entity_id: org.id,
    req
  });

  res.json({ message: "Organization deleted successfully" });
});




// GET NGO officer (organization owner) profile + organizations + projects + stats
router.get("/officer/:officerId", protectRoute, async (req, res) => {
  try {
    const { officerId } = req.params;

    const officer = await Organization.sequelize.models.User.findByPk(
      officerId,
      {
        attributes: ["id", "username", "email", "mobile", "profile_image", "role", "created_at"]
      }
    );

    if (!officer || officer.role !== "ngo_officer") {
      return res.status(404).json({ message: "NGO officer not found" });
    }

    const organizations = await Organization.findAll({
      where: { officer_id: officer.id }
    });

    const organizationIds = organizations.map(o => o.id);

    const projects = await Project.findAll({
      where: { organization_id: organizationIds }
    });

    const totalDonations = Number(
      await Donation.sum("amount", {
        where: { organization_id: organizationIds }
      }) || 0
    );

    const totalDisbursed = Number(
      await Disbursement.sum("amount", {
        where: { organization_id: organizationIds }
      }) || 0
    );

    res.json({
      officer: {
        id: officer.id,
        username: officer.username,
        email: officer.email,
        mobile: officer.mobile,
        profile_image: officer.profile_image,
        created_at: officer.created_at
      },
      stats: {
        totalOrganizations: organizations.length,
        totalProjects: projects.length,
        totalDonations,
        totalDisbursed,
        remainingFunds: Math.max(totalDonations - totalDisbursed, 0)
      },
      organizations,
      projects
    });
  } catch (error) {
    res.status(500).json({ message: "Internal server error" });
  }
});


export default router;
