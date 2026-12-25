import { BOOKING_STATUSES, NON_BLOCKING_STATUSES, normalizeBookingStatus } from "@/lib/constants";

// Pure booking and payment rules, shared by every route so they cannot drift apart.

export const MAX_RENTAL_DAYS = 90;
export const MAX_SEARCH_RANGE_DAYS = 366;
export const MAX_OPEN_REQUESTS = 5;
export const REQUEST_WINDOW_MS = 24 * 60 * 60 * 1000;

export type PaymentState =
  | "unpaid"
  | "held_in_escrow"
  | "released_to_owner"
  | "refunded"
  | "partial_deduction";

/** Money the platform is still responsible for. */
export const HELD_PAYMENT_STATES: PaymentState[] = ["held_in_escrow", "partial_deduction"];

const round2 = (value: number) => Math.round(value * 100) / 100;

export function daysBetween(start: Date, end: Date) {
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

export function isRequestExpired(
  booking: { Delivery_status?: string; requestExpiresAt?: Date | string | null },
  now = new Date()
) {
  return (
    normalizeBookingStatus(booking.Delivery_status || "") === BOOKING_STATUSES.WAITING_CONFIRMATION &&
    Boolean(booking.requestExpiresAt) &&
    new Date(booking.requestExpiresAt as Date | string).getTime() <= now.getTime()
  );
}

/** Mongo filter for bookings that hold a vehicle's calendar. Expired requests do not. */
export function blockingBookingFilter(now = new Date()): Record<string, any> {
  return {
    Delivery_status: { $nin: NON_BLOCKING_STATUSES },
    $nor: [
      { Delivery_status: BOOKING_STATUSES.WAITING_CONFIRMATION, requestExpiresAt: { $lte: now } },
    ],
  };
}

/** Mongo filter for a renter's unpaid requests, used to stop one account blocking many calendars. */
export function openRequestFilter(userId: string, now = new Date()): Record<string, any> {
  return {
    ...blockingBookingFilter(now),
    user_id: userId,
    Delivery_status: { $in: [BOOKING_STATUSES.WAITING_CONFIRMATION, BOOKING_STATUSES.WAITING_PAYMENT] },
    paymentState: { $in: ["unpaid", null] },
  };
}

/** A renter may cancel only before the vehicle is handed over. */
export function canRenterCancel(status: string) {
  const current = normalizeBookingStatus(status);
  return (
    current === BOOKING_STATUSES.WAITING_CONFIRMATION ||
    current === BOOKING_STATUSES.WAITING_PAYMENT ||
    current === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY
  );
}

export const PAYABLE_STATUSES: string[] = [
  BOOKING_STATUSES.WAITING_PAYMENT,
  BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY,
];

type MoneyRecord = {
  totalprice?: number;
  paymentState?: string | null;
  priceBreakdown?: { platformFee?: number; providerFee?: number; securityDeposit?: number } | null;
  depositDeduction?: { amount?: number } | null;
  cancellationSettlement?: { providerShare?: number; platformShare?: number } | null;
};

/** The provider's share of the rental, after the platform's cut. */
export function providerNet(booking: MoneyRecord) {
  return round2(Number(booking.totalprice || 0) - Number(booking.priceBreakdown?.providerFee || 0));
}

/** What to pay the provider for a finished trip, including any approved damage deduction. */
export function providerPayout(booking: MoneyRecord) {
  return round2(providerNet(booking) + Number(booking.depositDeduction?.amount || 0));
}

/** What the platform earns on a finished trip, from both sides. */
export function platformEarnings(booking: MoneyRecord) {
  return round2(Number(booking.priceBreakdown?.platformFee || 0) + Number(booking.priceBreakdown?.providerFee || 0));
}

/**
 * What a cancellation does to the money. The vehicle was never handed over, so the
 * deposit is always returned in full. The policy percentage applies to the rental and
 * the renter's fee; the rest is split between provider and platform as on a normal trip.
 */
export function cancellationOutcome(
  booking: MoneyRecord,
  refundPercent: number
): { refund: number; providerShare: number; platformShare: number; paymentState: PaymentState } {
  if (!HELD_PAYMENT_STATES.includes(booking.paymentState as PaymentState)) {
    return {
      refund: 0,
      providerShare: 0,
      platformShare: 0,
      paymentState: (booking.paymentState as PaymentState) || "unpaid",
    };
  }
  const kept = 1 - refundPercent / 100;
  const renterFee = Number(booking.priceBreakdown?.platformFee || 0);
  const providerShare = round2(providerNet(booking) * kept);
  const platformShare = round2(platformEarnings(booking) * kept);
  const paid = Number(booking.totalprice || 0) + renterFee + Number(booking.priceBreakdown?.securityDeposit || 0);
  return {
    refund: round2(paid - providerShare - platformShare),
    providerShare,
    platformShare,
    paymentState: "refunded",
  };
}

/** Contact details are shared only once a booking is accepted. */
export function isContactUnlocked(status: string) {
  const current = normalizeBookingStatus(status);
  return (
    current !== BOOKING_STATUSES.WAITING_CONFIRMATION &&
    current !== BOOKING_STATUSES.DECLINED &&
    current !== BOOKING_STATUSES.CANCELLED
  );
}

const HIDDEN = "Hidden until accepted";

export function hideRenterContact<T extends { Delivery_status?: string }>(booking: T): T {
  if (isContactUnlocked(booking.Delivery_status || "")) return booking;
  return { ...booking, email: HIDDEN, phone: HIDDEN, address: HIDDEN };
}

export function maskPrivateContact(text: string) {
  return text
    .replace(/[A-Z0-9._%+-]+\s*(?:@|\[at\]|\(at\))\s*[A-Z0-9.-]+\s*(?:\.|\[dot\]|\(dot\))\s*[A-Z]{2,}/gi, "[email hidden]")
    .replace(/\+?\d(?:[\s().-]*\d){8,14}/g, (match) =>
      // Keep ISO date ranges such as 2026-01-02 2026-01-05 readable.
      /^\d{4}-\d{2}-\d{2}(?:\D+\d{4}-\d{2}-\d{2})?$/.test(match) ? match : "[phone hidden]"
    );
}

/**
 * The demo payment records money as held without taking any. It is off in production
 * unless NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED=true is set on purpose, for example on a demo site.
 */
export function isDemoPaymentEnabled() {
  const flag = process.env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED;
  return flag ? flag === "true" : process.env.NODE_ENV !== "production";
}

/**
 * Pickup, return and damage photos are megabytes per booking. Everything that lists or
 * updates bookings leaves them in the database; only opening one booking loads them.
 */
export const WITHOUT_PHOTOS =
  "-pickupProof.photos -returnProof.photos -ownerReturnProof.photos -damageReport.photos";
