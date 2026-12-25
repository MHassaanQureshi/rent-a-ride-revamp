import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, getReturnDueAt, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { proofSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { user: sessionUser, response: authRes } = await requireSession();
    if (authRes || !sessionUser) return authRes!;

    const { id } = await params;
    const { doc, isRenter, response } = await loadBookingWithAccess(id, sessionUser);
    if (response || !doc) return response!;

    if (!isRenter) {
      return apiError("FORBIDDEN", "Only the customer of this booking can confirm vehicle pickup.", 403);
    }

    const parsed = proofSchema.safeParse(await readJson(req, MAX_UPLOAD_BYTES));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Pickup photos, fuel level, and odometer are required.", 400, formatZodErrors(parsed.error.issues));
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (
      current !== BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY &&
      current !== BOOKING_STATUSES.DELIVERED
    ) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot confirm vehicle received from status "${current}".`,
        409
      );
    }

    const now = new Date();
    doc.receivedAt = now;
    doc.returnDueAt = getReturnDueAt(doc.endDate);
    doc.remainingBalanceStatus = doc.remainingBalanceStatus || "due";
    doc.pickupProof = {
      photos: parsed.data.photos,
      fuelLevel: parsed.data.fuelLevel,
      odometerKm: parsed.data.odometerKm,
      note: parsed.data.note,
      at: now,
      by: "renter",
    };
    doc.Delivery_status = BOOKING_STATUSES.ACTIVE;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      { status: BOOKING_STATUSES.RECEIVED, at: now, by: "customer", note: "Customer tapped I Received the Vehicle." },
      { status: BOOKING_STATUSES.ACTIVE, at: now, by: "system", note: "Trip is now Active / In Use." },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Vehicle received. Enjoy your trip!",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/received");
  }
}
