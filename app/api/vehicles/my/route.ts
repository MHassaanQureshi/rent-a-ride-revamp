import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { requireProvider } from "@/lib/authz";

export async function GET() {
  try {
    const { user: sessionUser, response } = await requireProvider();
    if (response || !sessionUser) return response!;

    await connectDataBase();
    const vehicles = await Vehicle.find({ provider_id: sessionUser.id })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(vehicles);
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles/my");
  }
}
