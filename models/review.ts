import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema(
  {
    Vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true },
    booking_id: { type: mongoose.Schema.Types.ObjectId, ref: "bookings" },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, trim: true },
    rating: { type: Number, min: 1, max: 5 },
    review: { type: String, trim: true, maxlength: 1000 },
    direction: {
      type: String,
      enum: ["renter_to_vehicle", "provider_to_renter"],
      default: "renter_to_vehicle",
    },
    targetUser_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

ReviewSchema.index({ Vehicle_id: 1, createdAt: -1 });
ReviewSchema.index({ booking_id: 1, user_id: 1 });
// Only reviews tied to a booking must be unique; older and demo reviews have no booking_id.
ReviewSchema.index(
  { booking_id: 1, direction: 1 },
  { unique: true, partialFilterExpression: { booking_id: { $type: "objectId" } } }
);

export default mongoose.models.Review || mongoose.model("Review", ReviewSchema);
