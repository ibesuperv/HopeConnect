// AuditLog.js
import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema({
  actor_id: { type: Number, required: true },
  actor_role: { type: String, required: true },
  action: { type: String, required: true },
  entity_type: { type: String, required: true },
  entity_id: { type: Number, required: true },
  before: { type: Object },
  after: { type: Object },
  ip_address: { type: String },
  created_at: { type: Date, default: Date.now }
});

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
