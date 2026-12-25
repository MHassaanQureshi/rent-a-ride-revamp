/**
 * Removes fields that must not reach the public: registration documents and
 * admin notes. Also drops internal fields and `images`, an unused copy of `image`.
 */
export function toPublicVehicle<T extends object>(vehicle: T) {
  const { registrationDocs, docVerificationNote, images, priceInput, bookingLockUntil, suspendedReason, ...rest } = vehicle as T & {
    registrationDocs?: unknown;
    docVerificationNote?: unknown;
    images?: unknown;
    priceInput?: unknown;
    bookingLockUntil?: unknown;
    suspendedReason?: unknown;
  };
  return rest;
}
