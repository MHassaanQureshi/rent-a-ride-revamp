import mongoose from "mongoose";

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
  },
  { timestamps: true }
);

VehicleSchema.index({ provider_id: 1 });
VehicleSchema.index({ Vehicletype: 1, fuel_type: 1, price: 1 });

export default mongoose.models.Vehicle || mongoose.model("Vehicle", VehicleSchema);
