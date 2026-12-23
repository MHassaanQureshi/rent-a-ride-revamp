import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const raw = await request.json().catch(() => null) as { featured?: boolean } | null;
    if (typeof raw?.featured !== "boolean") {
      return apiError("VALIDATION_ERROR", "Choose feature or unfeature.", 400);
    }
    await connectDataBase();
    const vehicle = await Vehicle.findById(id);
    if (!vehicle) return apiError("NOT_FOUND", "Vehicle not found.", 404);
    vehicle.featured = raw.featured;
    await vehicle.save();
    return NextResponse.json({
      message: raw.featured ? "Vehicle featured." : "Vehicle unfeatured.",
      featured: vehicle.featured,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/vehicles/[id]/feature");
  }
}
