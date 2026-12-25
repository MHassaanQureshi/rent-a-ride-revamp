import mongoose, { Schema } from "mongoose";
import bcrypt from "bcrypt";

const DocumentRecordSchema = new Schema(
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

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: ["provider", "user", "admin", "superadmin"], default: "user", required: true },
    providerApprovalStatus: {
      type: String,
      enum: ["unapproved", "pending", "approved", "rejected"],
      default: "unapproved",
    },
    providerApprovedAt: { type: Date },
    providerApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    providerApprovalNote: { type: String, trim: true, default: "" },
    suspended: { type: Boolean, default: false },
    suspendedReason: { type: String, trim: true, default: "" },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },
    address: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending_review", "verified", "rejected"],
      default: "unverified",
    },
    verificationDocs: {
      cnicFront: { type: Schema.Types.Mixed, default: "" },
      cnicBack: { type: Schema.Types.Mixed, default: "" },
      licenseFront: { type: Schema.Types.Mixed, default: "" },
      licenseBack: { type: Schema.Types.Mixed, default: "" },
    },
    verificationSubmittedAt: { type: Date },
    verificationReviewedAt: { type: Date },
    verificationNote: { type: String, trim: true, default: "" },
    passwordChangedAt: { type: Date },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

UserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const saltRounds = 12;
    this.password = await bcrypt.hash(this.password, saltRounds);
    next();
  } catch (error) {
    next(error as Error);
  }
});

export default mongoose.models.User || mongoose.model("User", UserSchema);
