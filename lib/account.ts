import { connectDataBase } from "@/lib/db";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import { apiError } from "@/lib/api";
import { isAdminEmail } from "@/lib/authz";
import { HELD_PAYMENT_STATES, blockingBookingFilter } from "@/lib/bookingRules";

/**
 * Deletes an account and its listings. Refuses while a rental is open or money is held,
 * and keeps booking history because it is the other party's record too.
 * Returns an error response, or null on success.
 */
export async function deleteAccount(user: { id: string; email: string }) {
  if (isAdminEmail(user.email)) {
    return apiError("FORBIDDEN", "Admin accounts cannot be deleted here.", 403);
  }
  await connectDataBase();
  const party = { $or: [{ user_id: user.id }, { provider_id: user.id }] };
  const [open, held] = await Promise.all([
    bookings.countDocuments({ $and: [party, blockingBookingFilter()] }),
    bookings.countDocuments({ $and: [party, { paymentState: { $in: HELD_PAYMENT_STATES } }] }),
  ]);
  if (open > 0 || held > 0) {
    return apiError(
      "ACTIVE_BOOKINGS",
      open > 0
        ? "Finish or cancel your open bookings before deleting your account."
        : "A payment on one of your bookings is still being held. Please wait until it is settled.",
      409
    );
  }
  await Vehicle.deleteMany({ provider_id: user.id });
  const deleted = await User.findByIdAndDelete(user.id);
  return deleted ? null : apiError("NOT_FOUND", "User not found.", 404);
}
