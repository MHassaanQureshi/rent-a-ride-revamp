import mongoose from "mongoose";

const EscrowPaymentSchema = new mongoose.Schema(
  {
    booking_id: { type: mongoose.Schema.Types.ObjectId, ref: "bookings", required: true, index: true },
    renter_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    provider: {
      type: String,
      enum: ["demo", "jazzcash", "easypaisa", "stripe"],
      default: "demo",
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "PKR" },
    state: {
      type: String,
      enum: ["unpaid", "held_in_escrow", "released_to_owner", "refunded", "partial_deduction"],
      default: "unpaid",
    },
    providerRef: { type: String, trim: true, default: "" },
    history: {
      type: [
        {
          state: { type: String, required: true },
          at: { type: Date, default: Date.now },
          note: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.models.EscrowPayment ||
  mongoose.model("EscrowPayment", EscrowPaymentSchema);
