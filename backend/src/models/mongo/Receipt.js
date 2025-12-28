import mongoose from "mongoose";

const receiptSchema = new mongoose.Schema({
    disbursement_id: { type: Number, required: true },
    images: [{ type: String, required: true }],
    created_at: { type: Date, default: Date.now }
});

export const Receipt = mongoose.model("Receipt", receiptSchema);
