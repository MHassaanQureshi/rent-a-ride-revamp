import mongoose from "mongoose";

const DocFileSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    kind: {
      type: String,
      enum: ["slip", "license", "id_front", "id_back", "other"],
      default: "other",
    },
  },
  { _id: false }
);

const DocSchema = new mongoose.Schema(
  {
    car_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle" },
    booking_id: { type: mongoose.Schema.Types.ObjectId, ref: "bookings", required: true },
    image: { type: [String], default: [] },
    files: { type: [DocFileSchema], default: [] },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

DocSchema.index({ booking_id: 1 });

export default mongoose.models.Doc || mongoose.model("Doc", DocSchema);
