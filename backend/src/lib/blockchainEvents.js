// blockchainEvents.js
import { BlockchainEvent } from "../models/mongo/BlockchainEvent.js";

export const logBlockchainEvent = async ({
  entity_type,
  entity_id,
  action,
  tx_hash,
  block_number,
  payload
}) => {
  await BlockchainEvent.create({
    entity_type,
    entity_id,
    action,
    tx_hash,
    block_number,
    payload
  });
};
