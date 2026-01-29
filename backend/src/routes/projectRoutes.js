// projectRoutes.js
import express from "express";
import { Project } from "../models/mysql/Project.js";
import { Organization } from "../models/mysql/Organization.js";
import { Donation } from "../models/mysql/Donation.js";
import { Disbursement } from "../models/mysql/Disbursement.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import { getDonationStatusOnChain } from "../lib/blockchain.js";
import { logAudit } from "../lib/audit.js";

const router = express.Router();

router.post(
  "/",
  protectRoute,
  authorizeRoles("ngo_officer"),
  async (req, res) => {
    const org = await Organization.findByPk(req.body.organization_id);
    if (!org || org.officer_id !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const project = await Project.create({ ...req.body, status: "planned" });

    await logAudit({
      actor: req.user,
      action: "PROJECT_CREATED",
      entity_type: "project",
      entity_id: project.id,
      after: project.toJSON(),
      req
    });

    res.status(201).json(project);
  }
);

router.get("/", protectRoute, async (req, res) => {
  const projects = await Project.findAll({
    include: [{ model: Organization, as: "organization", attributes: ["id", "name"] }]
  });
  res.json(projects);
});

router.get(
  "/active",
  protectRoute,
  authorizeRoles("donor"),
  async (req, res) => {
    const projects = await Project.findAll({
      where: { status: "active" },
      include: [{ model: Organization, as: "organization", attributes: ["id", "name"] }]
    });
    res.json(projects);
  }
);

router.get(
  "/my",
  protectRoute,
  authorizeRoles("ngo_officer"),
  async (req, res) => {
    const projects = await Project.findAll({
      include: [{
        model: Organization,
        as: "organization",
        where: { officer_id: req.user.id }
      }]
    });
    res.json(projects);
  }
);

router.get(
  "/org/:orgId",
  protectRoute,
  async (req, res) => {
    res.json(await Project.findAll({ where: { organization_id: req.params.orgId } }));
  }
);

router.get("/:id", protectRoute, async (req, res) => {
  const project = await Project.findByPk(req.params.id, {
    include: [{ model: Organization, as: "organization", attributes: ["id", "name"] }]
  });
  if (!project) return res.status(404).json({ message: "Project not found" });
  res.json(project);
});

router.get("/:id/stats", protectRoute, async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const donations = await Donation.findAll({ where: { project_id: project.id } });

  let verifiedOnChain = 0;
  for (const d of donations) {
    try {
      const s = await getDonationStatusOnChain(d.id);
      if (Number(s) >= 1) verifiedOnChain += Number(d.amount);
    } catch { }
  }

  const totalDisbursed =
    (await Disbursement.sum("amount", { where: { project_id: project.id } })) || 0;

  res.json({
    project_id: project.id,
    target_amount: project.target_amount,
    verified_on_chain: verifiedOnChain,
    total_disbursed: totalDisbursed,
    remaining: Math.max(verifiedOnChain - totalDisbursed, 0)
  });
});

router.patch(
  "/:id/status",
  protectRoute,
  authorizeRoles("ngo_officer"),
  async (req, res) => {
    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: "Project not found" });

    const org = await Organization.findByPk(project.organization_id);
    if (!org || org.officer_id !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const transitions = { planned: ["active"], active: ["completed"], completed: [] };
    if (!transitions[project.status].includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid status transition" });
    }

    const before = project.toJSON();
    await project.update({ status: req.body.status });

    await logAudit({
      actor: req.user,
      action: "PROJECT_STATUS_UPDATED",
      entity_type: "project",
      entity_id: project.id,
      before,
      after: project.toJSON(),
      req
    });

    res.json(project);
  }
);

router.put("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const org = await Organization.findByPk(project.organization_id);
  if (!org || org.officer_id !== req.user.id) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  const before = project.toJSON();
  await project.update(req.body);

  await logAudit({
    actor: req.user,
    action: "PROJECT_UPDATED",
    entity_type: "project",
    entity_id: project.id,
    before,
    after: project.toJSON(),
    req
  });

  res.json(project);
});

router.delete("/:id", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  const project = await Project.findByPk(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });

  const org = await Organization.findByPk(project.organization_id);
  if (!org || org.officer_id !== req.user.id) {
    return res.status(403).json({ message: "Unauthorized" });
  }

  const hasFunds =
    (await Donation.count({ where: { project_id: project.id } })) > 0 ||
    (await Disbursement.count({ where: { project_id: project.id } })) > 0;

  if (hasFunds) {
    return res.status(400).json({ message: "Project cannot be deleted after financial activity" });
  }

  await project.destroy();

  await logAudit({
    actor: req.user,
    action: "PROJECT_DELETED",
    entity_type: "project",
    entity_id: project.id,
    req
  });

  res.json({ message: "Project deleted successfully" });
});

export default router;
