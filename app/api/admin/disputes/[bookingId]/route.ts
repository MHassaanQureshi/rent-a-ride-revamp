import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Vehicle from "@/models/vehicle";
import EscrowPayment from "@/models/escrowpayment";
import { createNotification } from "@/lib/notify";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { bookingId } = await params;
    if (!isValidObjectId(bookingId)) return apiError("INVALID_ID", "Invalid booking ID.", 400);
    const raw = await request.json().catch(() => null) as
      | { decision?: "no_deduction" | "deduct" | "full_deposit"; amount?: number; reason?: string }
      | null;
    if (!raw?.decision) return apiError("VALIDATION_ERROR", "Choose a dispute decision.", 400);
    await connectDataBase();
    const booking = await bookings.findById(bookingId);
    if (!booking) return apiError("NOT_FOUND", "Booking not found.", 404);
    if (booking.Delivery_status !== "Damaged / Under Review") {
      return apiError("INVALID_TRANSITION", "This booking is not under damage review.", 409);
    }
    const vehicle = await Vehicle.findById(booking.Vehicle_id).select("securityDeposit").lean<{ securityDeposit?: number } | null>();
    const deposit =
      typeof booking.priceBreakdown?.securityDeposit === "number"
        ? booking.priceBreakdown.securityDeposit
        : typeof vehicle?.securityDeposit === "number"
          ? vehicle.securityDeposit
          : 0;
    let deduction = 0;
    if (raw.decision === "full_deposit") deduction = deposit;
    if (raw.decision === "deduct") {
      deduction = Number(raw.amount || 0);
      if (!Number.isFinite(deduction) || deduction < 0 || deduction > deposit) {
        return apiError("VALIDATION_ERROR", "Deduction cannot be negative or exceed the deposit.", 400);
      }
    }
    booking.depositDeduction = {
      amount: deduction,
      reason: raw.reason?.trim() || "",
      decidedBy: "admin",
      decidedAt: new Date(),
    };
    booking.paymentState = deduction > 0 ? "partial_deduction" : "held_in_escrow";
    await booking.save();
    await EscrowPayment.findOneAndUpdate(
      { booking_id: bookingId },
      {
        $set: { state: booking.paymentState },
        $push: { history: { state: booking.paymentState, at: new Date(), note: raw.reason?.trim() || "Admin dispute decision." } },
      }
    );
    await createNotification(
      booking.user_id.toString(),
      "damage_resolved",
      "Damage dispute resolved",
      deduction > 0 ? `PKR ${deduction} was deducted from the security deposit.` : "No deposit deduction was approved.",
      "/dashboard/user",
      bookingId
    );
    return NextResponse.json({ message: "Dispute decision saved.", deposit, deduction, paymentState: booking.paymentState });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/disputes/[bookingId]");
  }
}
