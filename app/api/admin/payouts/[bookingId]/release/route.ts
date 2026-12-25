import { NextRequest, NextResponse } from "next/server";
import { apiError, handleApiError, isValidObjectId } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { connectDataBase } from "@/lib/db";
import bookings from "@/models/booking";
import EscrowPayment from "@/models/escrowpayment";
import { createNotification } from "@/lib/notify";

import { HELD_PAYMENT_STATES, providerPayout, WITHOUT_PHOTOS } from "@/lib/bookingRules";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const { response } = await requireAdmin();
    if (response) return response;
    const { bookingId } = await params;
    if (!isValidObjectId(bookingId)) return apiError("INVALID_ID", "Invalid booking ID.", 400);
    await connectDataBase();
    const booking = await bookings.findById(bookingId).select(WITHOUT_PHOTOS);
    if (!booking) return apiError("NOT_FOUND", "Booking not found.", 404);
    if (booking.Delivery_status !== "Completed") {
      return apiError("INVALID_TRANSITION", "Payouts require a completed booking.", 409);
    }
    if (!HELD_PAYMENT_STATES.includes(booking.paymentState)) {
      return apiError("INVALID_TRANSITION", "There is no held payment to release for this booking.", 409);
    }
    const payout = providerPayout(booking);
    booking.paymentState = "released_to_owner";
    await booking.save();
    await EscrowPayment.findOneAndUpdate(
      { booking_id: bookingId },
      {
        $set: { state: "released_to_owner" },
        $push: { history: { state: "released_to_owner", at: new Date(), note: `Payout of PKR ${payout} released by admin.` } },
      }
    );
    await createNotification(
      booking.provider_id.toString(),
      "payout_released",
      "Payout released",
      `PKR ${payout.toLocaleString("en-PK")} for ${booking.vehicle_name} was released.`,
      "/dashboard/provider",
      bookingId
    );
    return NextResponse.json({ message: "Payout released.", paymentState: "released_to_owner", payout });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/payouts/[bookingId]/release");
  }
}
