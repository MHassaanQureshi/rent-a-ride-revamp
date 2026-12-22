import { connectDataBase } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/api";
import { queryVehicles } from "@/lib/queries";

export async function GET(request: NextRequest) {
  try {
    await connectDataBase();
    const url = new URL(request.url);
    const vehicles = await queryVehicles(url.searchParams);
    return NextResponse.json(vehicles, { status: 200 });
  } catch (err) {
    return handleApiError(err, "GET /api/vehicles/filter");
  }
}
