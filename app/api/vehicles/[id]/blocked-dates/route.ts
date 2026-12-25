import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { blockedDatesSchema } from "@/lib/validation";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user, response } = await requireProvider();
    if (response || !user) return response!;
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const parsed = blockedDatesSchema.safeParse(await readJson(request));
    if (!parsed.success) return apiError("VALIDATION_ERROR", "Invalid blocked dates.", 400, formatZodErrors(parsed.error.issues));
    await connectDataBase();
    const vehicle = await Vehicle.findOne({ _id: id, provider_id: user.id });
    if (!vehicle) return apiError("FORBIDDEN", "Only the vehicle provider can block dates.", 403);
    const set = new Set<string>(vehicle.blockedDates || []);
    parsed.data.dates.forEach((date) => parsed.data.action === "block" ? set.add(date) : set.delete(date));
    if (set.size > 1000) return apiError("VALIDATION_ERROR", "Too many blocked dates.", 400);
    vehicle.blockedDates = Array.from(set).sort();
    await vehicle.save();
    return NextResponse.json({ blockedDates: vehicle.blockedDates });
  } catch (error) {
    return handleApiError(error, "POST /api/vehicles/[id]/blocked-dates");
  }
}
