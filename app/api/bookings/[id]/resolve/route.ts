import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { BOOKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";
import { loadBookingWithAccess } from "@/lib/queries";
import { resolveIssueSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle provider can resolve this issue.", 403);
    }

    const current = normalizeBookingStatus(doc.Delivery_status);
    if (current !== BOOKING_STATUSES.FLAGGED_ISSUE) {
      return apiError(
        "INVALID_TRANSITION",
        `Cannot resolve issue from status "${current}".`,
        409
      );
    }

    const raw = await req.json().catch(() => ({}));
    const parsed = resolveIssueSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid resolution details.", 400, formatZodErrors(parsed.error.issues));
    }

    const now = new Date();
    doc.issueFlag = {
      active: false,
      reason: doc.issueFlag?.reason || "",
      flaggedAt: doc.issueFlag?.flaggedAt || now,
      resolvedAt: now,
      resolutionNote: parsed.data.resolutionNote || "Resolved by provider.",
    };
    doc.finalPaymentConfirmed = Boolean(parsed.data.finalPaymentConfirmed);
    if (parsed.data.finalPaymentConfirmed) {
      doc.remainingBalanceStatus = "paid";
    }
    doc.completedAt = now;
    doc.Delivery_status = BOOKING_STATUSES.COMPLETED;
    doc.statusHistory = [
      ...(doc.statusHistory || []),
      {
        status: BOOKING_STATUSES.COMPLETED,
        at: now,
        by: "provider",
        note: parsed.data.resolutionNote || "Issue resolved and booking completed.",
      },
    ];
    await doc.save();

    return NextResponse.json({
      message: "Issue resolved and booking marked Completed.",
      updatedBooking: doc,
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/resolve");
  }
}
