import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, isValidObjectId, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireProvider } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import { vehicleDocumentsSchema } from "@/lib/validation";

import { rateLimit } from "@/lib/rateLimit";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user, response } = await requireProvider();
    if (response || !user) return response!;
    if (!(await rateLimit(`vehicle_documents:${user.id}`, 5, 60_000))) {
      return apiError("RATE_LIMITED", "Too many document uploads. Please wait.", 429);
    }
    const { id } = await params;
    if (!isValidObjectId(id)) return apiError("INVALID_ID", "Invalid vehicle ID.", 400);
    const parsed = vehicleDocumentsSchema.safeParse(await readJson(request, MAX_UPLOAD_BYTES));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Please upload valid vehicle documents.", 400, formatZodErrors(parsed.error.issues));
    }

    await connectDataBase();
    const vehicle = await Vehicle.findOne({ _id: id, provider_id: user.id });
    if (!vehicle) return apiError("FORBIDDEN", "Only the vehicle provider can upload these documents.", 403);
    vehicle.registrationDocs = parsed.data.registrationDocs.map((document) => ({
      url: document.url,
      expiryDate: new Date(`${document.expiryDate}T23:59:59.999Z`),
      status: "pending_review",
    }));
    vehicle.docVerificationStatus = "pending_review";
    vehicle.docVerificationReviewedAt = undefined;
    vehicle.docVerificationNote = "";
    await vehicle.save();

    return NextResponse.json({
      docVerificationStatus: vehicle.docVerificationStatus,
      registrationDocs: vehicle.registrationDocs,
    });
  } catch (error) {
    return handleApiError(error, "POST /api/vehicles/[id]/documents");
  }
}
