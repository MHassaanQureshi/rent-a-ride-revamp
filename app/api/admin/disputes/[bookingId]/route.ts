import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import Vehicle from "@/models/vehicle";
import EscrowPayment from "@/models/escrowpayment";
import { createNotification } from "@/lib/notify";

import { HELD_PAYMENT_STATES, WITHOUT_PHOTOS } from "@/lib/bookingRules";

/** Photos for one dispute, loaded when the admin opens them. */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { bookingId } = await params;
    if (!isValidObjectId(bookingId)) return apiError("INVALID_ID", "Invalid booking ID.", 400);
    await connectDataBase();
    const booking = await bookings
      .findById(bookingId)
      .select("pickupProof returnProof ownerReturnProof damageReport")
      .lean<Record<string, { photos?: unknown }> | null>();
    if (!booking) return apiError("NOT_FOUND", "Booking not found.", 404);
    return NextResponse.json({
      pickup: booking.pickupProof?.photos || null,
      return: booking.returnProof?.photos || null,
      owner: booking.ownerReturnProof?.photos || null,
      damage: booking.damageReport?.photos || [],
    });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/disputes/[bookingId]");
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { bookingId } = await params;
    if (!isValidObjectId(bookingId)) return apiError("INVALID_ID", "Invalid booking ID.", 400);
    const raw = await readJson(request) as
      | { decision?: "no_deduction" | "deduct" | "full_deposit"; amount?: number; reason?: string }
      | null;
    if (!raw || !["no_deduction", "deduct", "full_deposit"].includes(raw.decision || "")) return apiError("VALIDATION_ERROR", "Choose a dispute decision.", 400);
    await connectDataBase();
    const booking = await bookings.findById(bookingId).select(WITHOUT_PHOTOS);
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
    const paid = HELD_PAYMENT_STATES.includes(booking.paymentState);
    if (raw.decision === "full_deposit") deduction = deposit;
    if (raw.decision === "deduct") {
      deduction = Number(raw.amount || 0);
      if (!Number.isFinite(deduction) || deduction < 0 || deduction > deposit) {
        return apiError("VALIDATION_ERROR", "Deduction cannot be negative or exceed the deposit.", 400);
      }
    }
    booking.depositDeduction = {
      amount: deduction,
      reason: String(raw.reason || "").trim().slice(0, 1000),
      decidedBy: "admin",
      decidedAt: new Date(),
    };
    // An unpaid booking has no money to hold back; only record the decision.
    if (paid) booking.paymentState = deduction > 0 ? "partial_deduction" : "held_in_escrow";
    await booking.save();
    if (paid) await EscrowPayment.findOneAndUpdate(
      { booking_id: bookingId },
      {
        $set: { state: booking.paymentState },
        $push: { history: { state: booking.paymentState, at: new Date(), note: String(raw.reason || "").trim() || "Admin dispute decision." } },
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
