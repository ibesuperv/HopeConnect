// Receipt.js
import mongoose from "mongoose";

const receiptSchema = new mongoose.Schema({
  disbursement_id: { type: Number, required: true, unique: true },
  images: [{ type: String, required: true }],
  image_hashes: [{ type: String, required: true }],
  created_at: { type: Date, default: Date.now }
});

export const Receipt = mongoose.model("Receipt", receiptSchema);
