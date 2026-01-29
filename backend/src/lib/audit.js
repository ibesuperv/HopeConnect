// ./lib/audit.js
import { AuditLog } from "../models/mongo/AuditLog.js";

export const logAudit = async ({
  actor,
  action,
  entity_type,
  entity_id,
  before,
  after,
  req
}) => {
  await AuditLog.create({
    actor_id: actor.id,
    actor_role: actor.role,
    action,
    entity_type,
    entity_id,
    before,
    after,
    ip_address: req.ip
  });
};
