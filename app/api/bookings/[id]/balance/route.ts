import { NextRequest, NextResponse } from "next/server";
import { apiError, formatZodErrors, handleApiError } from "@/lib/api";
import { requireSession } from "@/lib/authz";
import { loadBookingWithAccess } from "@/lib/queries";
import { balanceUpdateSchema } from "@/lib/validation";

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
      return apiError("FORBIDDEN", "Only the vehicle provider can update remaining balance status.", 403);
    }

    const raw = await req.json().catch(() => null);
    const parsed = balanceUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid balance status.", 400, formatZodErrors(parsed.error.issues));
    }

    doc.remainingBalanceStatus = parsed.data.remainingBalanceStatus;
    if (parsed.data.remainingBalanceStatus === "paid") {
      doc.finalPaymentConfirmed = true;
    }
    await doc.save();

    return NextResponse.json({
      message:
        parsed.data.remainingBalanceStatus === "paid"
          ? "Remaining 50% balance marked as paid."
          : "Remaining 50% balance marked as due.",
      updatedBooking: doc,
    });
  } catch (err) {
    return handleApiError(err, "POST /api/bookings/[id]/balance");
  }
}
