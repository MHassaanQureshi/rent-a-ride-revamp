import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError, readJson } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { lateNoteSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle provider can update overdue notes.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.OVERDUE) {
      return apiError(
        "INVALID_TRANSITION",
        "Late-return notes can only be updated while the booking is Overdue.",
        409
      );
    }

    const raw = await readJson(req);
    const parsed = lateNoteSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid late-return note.", 400, formatZodErrors(parsed.error.issues));
    }

    const now = new Date();
    if (typeof parsed.data.note === "string") {
      doc.lateReturnNote = parsed.data.note;
    }
    if (typeof parsed.data.escalated === "boolean") {
      doc.escalated = parsed.data.escalated;
    }
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.OVERDUE,
        at: now,
        by: "provider",
        note: parsed.data.escalated
          ? `Escalated${parsed.data.note ? `: ${parsed.data.note}` : ""}`
          : parsed.data.note || "Late-return note updated.",
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: parsed.data.escalated ? "Overdue booking escalated." : "Late-return note saved.",
      updatedBooking: { _id: doc._id, Delivery_status: doc.Delivery_status },
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/late-note");
  }
}
