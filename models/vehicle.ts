import mongoose from "mongoose";

const DocumentRecordSchema = new mongoose.Schema(
  {
    url: { type: String, default: "" },
    expiryDate: { type: Date },
    status: {
      type: String,
      enum: ["valid", "pending_review", "expired", "rejected"],
      default: "pending_review",
    },
  },
  { _id: false }
);

const VehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    fuel_type: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    availability: { type: String, enum: ["Yes", "No"], default: "Yes" },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    Vehicletype: { type: String, enum: ["bike", "car", "pickup"], required: true },
    image: { type: [String], default: [] },
    images: { type: [String], default: [] },
    fromavailabilityDate: { type: String, default: "" },
    toavailabilityDate: { type: String, default: "" },
    bookedfromDate: { type: String, default: "" },
    bookedtillDate: { type: String, default: "" },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    docVerificationStatus: {
      type: String,
      enum: ["unverified", "pending_review", "verified", "rejected"],
      default: "unverified",
    },
    registrationDocs: { type: [mongoose.Schema.Types.Mixed], default: [] },
    docVerificationReviewedAt: { type: Date },
    docVerificationNote: { type: String, trim: true, default: "" },
    driverMode: {
      type: String,
      enum: ["self_drive", "with_driver", "both"],
      default: "self_drive",
    },
    driverFeePerDay: { type: Number, min: 0, default: 0 },
    blockedDates: { type: [String], default: [] },
    bookingMode: {
      type: String,
      enum: ["instant_book", "request_to_approve"],
      default: "request_to_approve",
    },
    cancellationPolicy: {
      type: String,
      enum: ["flexible", "moderate", "strict"],
      default: "moderate",
    },
    securityDeposit: { type: Number, min: 0 },
    // What the provider typed, in their own currency. `price` and the fees above stay in PKR.
    priceInput: {
      price: { amount: Number, currency: String },
      driverFeePerDay: { amount: Number, currency: String },
      securityDeposit: { amount: Number, currency: String },
    },
    bookingLockUntil: { type: Date },
    featured: { type: Boolean, default: false },
    isSuspended: { type: Boolean, default: false },
    suspendedReason: { type: String, trim: true, default: "" },
    suspendedAt: { type: Date },
  },
  { timestamps: true }
);

VehicleSchema.index({ provider_id: 1 });
VehicleSchema.index({ Vehicletype: 1, fuel_type: 1, price: 1 });

export default mongoose.models.Vehicle || mongoose.model("Vehicle", VehicleSchema);
