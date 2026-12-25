import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Vehicle from "@/models/vehicle";
import { WITHOUT_PHOTOS } from "@/lib/bookingRules";
import { handleApiError } from "@/lib/api";

export async function GET() {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    await connectDataBase();
    const disputes = await bookings
      .find({ Delivery_status: "Damaged / Under Review" })
      .select(WITHOUT_PHOTOS)
      .sort({ updatedAt: -1 })
      .lean();
    const vehicleIds = Array.from(new Set(disputes.map((item: any) => item.Vehicle_id?.toString()).filter(Boolean)));
    const vehicles = await Vehicle.find({ _id: { $in: vehicleIds } })
      .select("name securityDeposit")
      .lean();
    const vehicleMap = new Map(vehicles.map((item: any) => [item._id.toString(), item]));
    return NextResponse.json(disputes.map((item: any) => {
      const vehicle: any = vehicleMap.get(item.Vehicle_id?.toString());
      return {
        _id: item._id.toString(),
        vehicleName: item.vehicle_name,
        status: item.Delivery_status,
        pickupProof: item.pickupProof,
        returnProof: item.returnProof,
        ownerReturnProof: item.ownerReturnProof,
        damageReport: item.damageReport,
        deposit: typeof item.priceBreakdown?.securityDeposit === "number"
          ? item.priceBreakdown.securityDeposit
          : typeof vehicle?.securityDeposit === "number"
            ? vehicle.securityDeposit
            : 0,
      };
    }));
  } catch (error) {
    return handleApiError(error, "GET /api/admin/disputes");
  }
}
