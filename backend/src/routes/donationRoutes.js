// donationRoutes.js
import express from "express";
import { Donation } from "../models/mysql/Donation.js";
import { Project } from "../models/mysql/Project.js";
import { Organization } from "../models/mysql/Organization.js";
import { protectRoute, authorizeRoles } from "../middleware/auth.middleware.js";
import {
  createDonationOnChain,
  approveDonationOnChain,
  getDonationStatusOnChain
} from "../lib/blockchain.js";
import { logAudit } from "../lib/audit.js";
import { logBlockchainEvent } from "../lib/blockchainEvents.js";
import { User } from "../models/mysql/User.js";
import { Op } from "sequelize";


const router = express.Router();
const STATUS_MAP = ["CREATED", "APPROVED", "DISBURSED"];

const getFinalStatus = async id => {
  try {
    const s = await getDonationStatusOnChain(id);
    return STATUS_MAP[Number(s)];
  } catch {
    return null;
  }
};



router.post(
  "/",
  protectRoute,
  authorizeRoles("donor"),
  async (req, res) => {
    try {
      const { project_id, amount, payment_ref } = req.body;

      if (!project_id || Number(amount) <= 0) {
        return res.status(400).json({ message: "Invalid project or amount" });
      }

      const project = await Project.findByPk(project_id);
      if (!project || project.status !== "active") {
        return res.status(400).json({ message: "Project not available for donation" });
      }

      const donation = await Donation.create({
        donor_id: req.user.id,
        project_id,
        organization_id: project.organization_id,
        amount,
        payment_ref,
        status: "pending"
      });

      const tx = await createDonationOnChain(donation.id, donation.amount);

      await logBlockchainEvent({
        entity_type: "donation",
        entity_id: donation.id,
        action: "DONATION_CREATED",
        tx_hash: tx.transactionHash,
        block_number: tx.blockNumber,
        payload: { amount: donation.amount }
      });

      await logAudit({
        actor: req.user,
        action: "DONATION_CREATED",
        entity_type: "donation",
        entity_id: donation.id,
        after: donation.toJSON(),
        req
      });

      res.status(201).json(donation);
    } catch (e) {
      res.status(500).json({ message: e.message });
    }
  }
);

router.get(
  "/my",
  protectRoute,
  authorizeRoles("donor"),
  async (req, res) => {
    const donations = await Donation.findAll({
      where: { donor_id: req.user.id },
      include: [{ model: Project, as: "project", attributes: ["id", "title"] }]
    });

    const enriched = await Promise.all(
      donations.map(async d => ({
        ...d.toJSON(),
        finalStatus: (await getFinalStatus(d.id)) ?? d.status
      }))
    );

    res.json(enriched);
  }
);


router.put(
  "/:id/verify",
  protectRoute,
  authorizeRoles("ngo_officer"),
  async (req, res) => {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ message: "Donation not found" });

    const org = await Organization.findByPk(donation.organization_id);
    if (!org || org.officer_id !== req.user.id) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    const chainStatus = await getFinalStatus(donation.id);
    if (chainStatus && chainStatus !== "CREATED") {
      return res.status(400).json({ message: "Donation already processed on-chain" });
    }

    const tx = await approveDonationOnChain(donation.id);
    await donation.update({ status: "verified" });
    await Project.increment(
      { collected_amount: donation.amount },
      { where: { id: donation.project_id } }
    );
    await logBlockchainEvent({
      entity_type: "donation",
      entity_id: donation.id,
      action: "DONATION_APPROVED",
      tx_hash: tx.transactionHash,
      block_number: tx.blockNumber
    });

    await logAudit({
      actor: req.user,
      action: "DONATION_APPROVED",
      entity_type: "donation",
      entity_id: donation.id,
      before: { status: "pending" },
      after: { status: "verified" },
      req
    });

    res.json({
      donationId: donation.id,
      blockchainStatus: "APPROVED"
    });
  }
);

router.get(
  "/:id/blockchain-status",
  protectRoute,
  async (req, res) => {
    const status = await getDonationStatusOnChain(req.params.id);
    res.json({
      donationId: req.params.id,
      blockchainStatus: STATUS_MAP[Number(status)]
    });
  }
);


router.get("/:id/officer", protectRoute, async (req, res) => {
  const org = await Organization.findByPk(req.params.id);
  if (!org) {
    return res.status(404).json({ message: "Organization not found" });
  }

  const officer = await User.findByPk(org.officer_id, {
    attributes: ["id", "username", "email", "profile_image", "created_at"]
  });

  if (!officer) {
    return res.status(404).json({ message: "NGO officer not found" });
  }

  const organizationsCount = await Organization.count({
    where: { officer_id: officer.id }
  });

  const projectsCount = await Project.count({
    include: [{
      model: Organization,
      where: { officer_id: officer.id }
    }]
  });

  res.json({
    officer,
    organizations_count: organizationsCount,
    projects_count: projectsCount
  });
});

router.post("/anonymous", async (req, res) => {
  try {
    const { project_id, amount, payment_ref } = req.body;

    if (!project_id || Number(amount) <= 0) {
      return res.status(400).json({ message: "Invalid project or amount" });
    }

    const project = await Project.findByPk(project_id);
    if (!project || project.status !== "active") {
      return res.status(400).json({ message: "Project not available" });
    }

    const donation = await Donation.create({
      donor_id: null,                 // ✅ correct
      donor_name: "Anonymous",        // ✅ correct
      project_id,
      organization_id: project.organization_id,
      amount,
      payment_ref,
      status: "pending"
    });

    const tx = await createDonationOnChain(donation.id, donation.amount);

    await logBlockchainEvent({
      entity_type: "donation",
      entity_id: donation.id,
      action: "ANONYMOUS_DONATION_CREATED",
      tx_hash: tx.transactionHash,
      block_number: tx.blockNumber,
      payload: { amount }
    });

    res.status(201).json({
      reference_id: donation.id,
      message: "Donation created anonymously"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});




router.get("/anonymous/:id/status", async (req, res) => {
  const donation = await Donation.findByPk(req.params.id);

  if (!donation || donation.donor_name !== "Anonymous") {
    return res.status(404).json({ message: "Donation not found" });
  }

  const chainStatus = await getFinalStatus(donation.id);

  res.json({
    donation_id: donation.id,
    status: chainStatus ?? donation.status,
    verified_by_ngo: donation.status === "verified"
  });
});


router.get("/project/:projectId/donors", protectRoute, async (req, res) => {
  const donations = await Donation.findAll({
    where: { project_id: req.params.projectId },
    include: [{
      model: User,
      as: "donor",
      attributes: ["id", "username", "profile_image"],
      required: false
    }],
    order: [["created_at", "DESC"]]
  });

  const donors = donations.map(d => ({
    name: d.donor_name || d.donor?.username || "Anonymous",
    amount: d.amount,
    donated_at: d.created_at,
    status: d.status // Include status for frontend filtering
  }));

  res.json(donors);
});



router.get("/recent", protectRoute, async (req, res) => {
  const lastWeek = new Date();
  lastWeek.setDate(lastWeek.getDate() - 7);

  const donations = await Donation.findAll({
    where: {
      created_at: { [Op.gte]: lastWeek }
    },
    include: [
      { model: Project, as: "project", attributes: ["id", "title"] },
      { model: Organization, as: "organization", attributes: ["id", "name"] },
      { model: User, as: "donor", attributes: ["id", "username"], required: false }
    ]
    ,
    order: [["created_at", "DESC"]]
  });

  res.json(donations);
});

router.get("/top-donors", protectRoute, async (req, res) => {
  const donors = await Donation.findAll({
    attributes: [
      "donor_id",
      [Donation.sequelize.fn("SUM", Donation.sequelize.col("amount")), "total_amount"]
    ],
    where: { donor_id: { [Op.ne]: null } },
    include: [{
      model: User,
      as: "donor",
      attributes: ["id", "username", "profile_image"]
    }],
    group: ["donor_id", "donor.id"],
    order: [[Donation.sequelize.literal("total_amount"), "DESC"]],
    limit: 10
  });

  res.json(donors);
});

router.get(
  "/:id",
  protectRoute,
  async (req, res) => {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ message: "Donation not found" });

    if (donation.donor_id !== req.user.id && req.user.role !== "ngo_officer") {
      return res.status(403).json({ message: "Access denied" });
    }

    const chainStatus = await getFinalStatus(donation.id);

    res.json({
      ...donation.toJSON(),
      finalStatus: chainStatus ?? donation.status,
      source: chainStatus ? "blockchain" : "database"
    });
  }
);

router.get("/project/:projectId", protectRoute, authorizeRoles("ngo_officer"), async (req, res) => {
  try {
    const donations = await Donation.findAll({
      where: { project_id: req.params.projectId },
      include: [{
        model: User,
        as: "donor",
        attributes: ["id", "username", "profile_image"],
        required: false
      }],
      order: [["created_at", "DESC"]]
    });
    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


export default router;