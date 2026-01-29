// BlockchainEvent.js
import mongoose from "mongoose";

const blockchainEventSchema = new mongoose.Schema({
  entity_type: { type: String, required: true },
  entity_id: { type: Number, required: true },
  action: { type: String, required: true },
  tx_hash: { type: String, required: false },
  block_number: { type: Number },
  payload: { type: Object },
  created_at: { type: Date, default: Date.now }
});

export const BlockchainEvent = mongoose.model(
  "BlockchainEvent",
  blockchainEventSchema
);
