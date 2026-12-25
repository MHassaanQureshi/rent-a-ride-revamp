import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson, MAX_UPLOAD_BYTES } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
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
    const { doc, isProviderOwner, response } = await loadBookingWithAccess(id, sessionUser);
    if (response || !doc) return response!;

    if (!isProviderOwner) {
      return apiError(
        "FORBIDDEN",
        "Only the vehicle owner can confirm receipt of the returned vehicle.",
        403
      );
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.RETURNED) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot confirm vehicle returned back from status "${current}".`,
        409
      );
    }

    const now = new Date();
    const raw = await readJson(req, MAX_UPLOAD_BYTES);
    if (raw && raw.returnProof) {
      const parsed = proofSchema.safeParse(raw.returnProof);
      if (!parsed.success) {
        return apiError("VALIDATION_ERROR", "Return proof is incomplete.", 400, formatZodErrors(parsed.error.issues));
      }
      doc.ownerReturnProof = {
        photos: parsed.data.photos,
        fuelLevel: parsed.data.fuelLevel,
        odometerKm: parsed.data.odometerKm,
        note: parsed.data.note,
        at: now,
        by: "provider",
      };
    }
    doc.providerReceivedBackAt = doc.providerReceivedBackAt || now;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.RETURNED,
        at: now,
        by: "provider",
        note: "Owner confirmed vehicle received back. Return verification open.",
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Receipt confirmed. Please complete the return check.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/received-back");
  }
}
