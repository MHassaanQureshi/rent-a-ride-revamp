import mongoose from "mongoose";

const IssueFlagSchema = new mongoose.Schema(
  {
    active: { type: Boolean, default: false },
    reason: { type: String, trim: true, default: "" },
    flaggedAt: { type: Date },
    resolvedAt: { type: Date },
    resolutionNote: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const DamageReportSchema = new mongoose.Schema(
  {
    description: { type: String, trim: true, default: "" },
    photos: { type: [String], default: [] },
    repairNote: { type: String, trim: true, default: "" },
    reportedAt: { type: Date },
    resolvedAt: { type: Date },
    resolutionNote: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const StatusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    by: { type: String, enum: ["customer", "renter", "provider", "system"], required: true },
    note: { type: String, trim: true },
  },
  { _id: false }
);

const bookingsSchema = new mongoose.Schema(
  {
    bookingNumber: { type: String, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    vehicle_name: { type: String, default: "none", trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, min: 1 },
    dailyRate: { type: Number, min: 0 },
    totalprice: { type: Number, required: true, min: 0 },
    paymentmethod: { type: String, required: true },
    Delivery_status: {
      type: String,
      enum: [
        "Delivered",
        "Accepted Waiting for Delivery",
        "Booked Waiting for initial Payment",
        "Declined",
        "cancelled",
        "Cancelled",
        "received",
        "Booked Waiting for Confirmation",
        // New Clean Showroom Return & Damage lifecycle (section 7.3)
        "Active / In Use",
        "Overdue",
        "Returned - Waiting for Owner Confirmation",
        "Damaged / Under Review",
        "Completed",
        // Legacy values preserved for backward compatibility
        "Overdue / Flagged",
        "Returned - Waiting for Owner Clearance",
        "Flagged with Issue",
      ],
      default: "Booked Waiting for Confirmation",
    },
    cancelledBy: { type: String, enum: ["customer", "renter", "provider"] },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    Vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true },
    userDeleted: { type: Boolean, default: false },
    providerDeleted: { type: Boolean, default: false },
    providerasUserDeleted: { type: Boolean, default: false },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Handover, Return & Damage Verification fields (section 7.3)
    receivedAt: { type: Date },
    returnDueAt: { type: Date },
    overdueAt: { type: Date },
    overdueFlaggedAt: { type: Date },
    returnedAt: { type: Date },
    providerReceivedBackAt: { type: Date },
    damageCheck: { type: String, enum: ["none", "damage"] },
    damageReport: { type: DamageReportSchema },
    completedAt: { type: Date },
    agentConfirmationId: { type: String, select: false },
    remainingBalanceStatus: { type: String, enum: ["due", "paid"], default: "due" },
    finalPaymentConfirmed: { type: Boolean, default: false },
    lateReturnNote: { type: String, trim: true },
    escalated: { type: Boolean, default: false },
    issueFlag: { type: IssueFlagSchema },
    conditionNote: { type: String, trim: true },
    statusHistory: { type: [StatusHistorySchema], default: [] },
  },
  { timestamps: true }
);

bookingsSchema.index({ Vehicle_id: 1, startDate: 1, endDate: 1 });
bookingsSchema.index({ user_id: 1 });
bookingsSchema.index({ provider_id: 1 });
bookingsSchema.index({ Delivery_status: 1, returnDueAt: 1 });
bookingsSchema.index({ agentConfirmationId: 1 }, { unique: true, sparse: true });

export default mongoose.models.bookings || mongoose.model("bookings", bookingsSchema);
