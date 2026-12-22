import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema(
  {
    Vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true },
    booking_id: { type: mongoose.Schema.Types.ObjectId, ref: "bookings" },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, trim: true },
    rating: { type: Number, min: 1, max: 5 },
    review: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

ReviewSchema.index({ Vehicle_id: 1, createdAt: -1 });
ReviewSchema.index({ booking_id: 1, user_id: 1 });

export default mongoose.models.Review || mongoose.model("Review", ReviewSchema);
