export const BOOKING_STATUSES = {
  WAITING_CONFIRMATION: "Booked Waiting for Confirmation",
  WAITING_PAYMENT: "Booked Waiting for initial Payment",
  ACCEPTED_WAITING_DELIVERY: "Accepted Waiting for Delivery",
  DELIVERED: "Delivered",
  RECEIVED: "received",
  ACTIVE: "Active / In Use",
  OVERDUE: "Overdue",
  RETURNED: "Returned - Waiting for Owner Confirmation",
  DAMAGED: "Damaged / Under Review",
  // Backward-compatible alias for the older flag-issue route.
  FLAGGED_ISSUE: "Damaged / Under Review",
  COMPLETED: "Completed",
  DECLINED: "Declined",
  CANCELLED: "cancelled",
} as const;

export const LEGACY_CANCELLED = "Cancelled";

// Bookings in these statuses do NOT block a vehicle's calendar
export const NON_BLOCKING_STATUSES = [
  BOOKING_STATUSES.DECLINED,
  BOOKING_STATUSES.CANCELLED,
  LEGACY_CANCELLED,
  BOOKING_STATUSES.COMPLETED,
];

// Bookings in these statuses still block deletion of a vehicle without warning
export const ACTIVE_VEHICLE_BLOCKING_STATUSES = [
  BOOKING_STATUSES.WAITING_CONFIRMATION,
  BOOKING_STATUSES.WAITING_PAYMENT,
  BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY,
  BOOKING_STATUSES.DELIVERED,
  BOOKING_STATUSES.RECEIVED,
  BOOKING_STATUSES.ACTIVE,
  BOOKING_STATUSES.OVERDUE,
  "Overdue / Flagged",
  BOOKING_STATUSES.RETURNED,
  "Returned - Waiting for Owner Clearance",
  BOOKING_STATUSES.DAMAGED,
  "Flagged with Issue",
];

/**
 * Normalizes legacy status strings to the Clean Showroom canonical status values.
 */
export function normalizeBookingStatus(status: string): string {
  if (!status) return BOOKING_STATUSES.WAITING_CONFIRMATION;
  if (status === LEGACY_CANCELLED || status.toLowerCase() === "cancelled") {
    return BOOKING_STATUSES.CANCELLED;
  }
  if (status === "Overdue / Flagged") return BOOKING_STATUSES.OVERDUE;
  if (status === "Returned - Waiting for Owner Clearance") return BOOKING_STATUSES.RETURNED;
  if (status === "Flagged with Issue") return BOOKING_STATUSES.DAMAGED;
  return status;
}

export function isCancelledStatus(status: string): boolean {
  const s = normalizeBookingStatus(status);
  return s === BOOKING_STATUSES.CANCELLED;
}

export function isInactiveBookingStatus(status: string): boolean {
  const s = normalizeBookingStatus(status);
  return (
    s === BOOKING_STATUSES.CANCELLED ||
    s === BOOKING_STATUSES.DECLINED ||
    s === BOOKING_STATUSES.COMPLETED
  );
}

export function isCompletedBookingStatus(status: string): boolean {
  const s = normalizeBookingStatus(status);
  return s === BOOKING_STATUSES.COMPLETED || s === BOOKING_STATUSES.RECEIVED;
}

export function isActiveLifecycleStatus(status: string): boolean {
  const s = normalizeBookingStatus(status);
  return (
    s === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY ||
    s === BOOKING_STATUSES.DELIVERED ||
    s === BOOKING_STATUSES.ACTIVE ||
    s === BOOKING_STATUSES.OVERDUE ||
    s === BOOKING_STATUSES.RETURNED ||
    s === BOOKING_STATUSES.DAMAGED
  );
}

export function isDeletableBookingStatus(status: string): boolean {
  const s = normalizeBookingStatus(status);
  return (
    s === BOOKING_STATUSES.COMPLETED ||
    s === BOOKING_STATUSES.DECLINED ||
    s === BOOKING_STATUSES.CANCELLED ||
    s === BOOKING_STATUSES.RECEIVED
  );
}

export const STATUS_DISPLAY_LABELS: Record<string, string> = {
  [BOOKING_STATUSES.WAITING_CONFIRMATION]: "Booked Waiting for Confirmation",
  [BOOKING_STATUSES.WAITING_PAYMENT]: "Booked Waiting for initial Payment",
  [BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY]: "Accepted Waiting for Delivery",
  [BOOKING_STATUSES.DELIVERED]: "Delivered",
  [BOOKING_STATUSES.RECEIVED]: "Received",
  [BOOKING_STATUSES.ACTIVE]: "Active / In Use",
  [BOOKING_STATUSES.OVERDUE]: "Overdue",
  [BOOKING_STATUSES.RETURNED]: "Returned — Waiting for Owner Confirmation",
  [BOOKING_STATUSES.DAMAGED]: "Damaged / Under Review",
  [BOOKING_STATUSES.COMPLETED]: "Completed & Cleared",
  [BOOKING_STATUSES.DECLINED]: "Declined",
  [BOOKING_STATUSES.CANCELLED]: "Cancelled",
  [LEGACY_CANCELLED]: "Cancelled",
  // Legacy keys mapped for display
  "Overdue / Flagged": "Overdue",
  "Returned - Waiting for Owner Clearance": "Returned — Waiting for Owner Confirmation",
  "Flagged with Issue": "Damaged / Under Review",
};

/**
 * Allowed legacy status transitions via POST /api/bookings/[id]/status.
 * Post-Received transitions use dedicated routes under /api/bookings/[id]/*.
 */
export function canTransitionStatus(
  currentRaw: string,
  nextRaw: string,
  actor: "renter" | "provider"
): boolean {
  const current = normalizeBookingStatus(currentRaw);
  const next = normalizeBookingStatus(nextRaw);

  if (current === next) return false;

  if (actor === "provider") {
    if (
      current === BOOKING_STATUSES.WAITING_CONFIRMATION &&
      (next === BOOKING_STATUSES.WAITING_PAYMENT || next === BOOKING_STATUSES.DECLINED)
    ) {
      return true;
    }
    if (
      current === BOOKING_STATUSES.WAITING_PAYMENT &&
      (next === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY || next === BOOKING_STATUSES.DECLINED)
    ) {
      return true;
    }
    if (
      current === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY &&
      next === BOOKING_STATUSES.DELIVERED
    ) {
      return true;
    }
    return false;
  }

  if (actor === "renter") {
    if (
      next === BOOKING_STATUSES.CANCELLED &&
      (current === BOOKING_STATUSES.WAITING_CONFIRMATION ||
        current === BOOKING_STATUSES.WAITING_PAYMENT ||
        current === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY)
    ) {
      return true;
    }
    if (
      (next === BOOKING_STATUSES.RECEIVED || next === BOOKING_STATUSES.ACTIVE) &&
      (current === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY ||
        current === BOOKING_STATUSES.DELIVERED)
    ) {
      return true;
    }
    return false;
  }

  return false;
}

/**
 * Clean Showroom status badge colours:
 * Emerald (#059669 / #ECFDF5), Amber (#D97706 / #FEF3C7), Rose (#DC2626 / #FEE2E2)
 */
export function getStatusBadgeClass(status: string): string {
  const s = normalizeBookingStatus(status);
  switch (s) {
    case BOOKING_STATUSES.WAITING_CONFIRMATION:
    case BOOKING_STATUSES.WAITING_PAYMENT:
    case BOOKING_STATUSES.RETURNED:
      return "bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30";
    case BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY:
    case BOOKING_STATUSES.DELIVERED:
    case BOOKING_STATUSES.ACTIVE:
    case BOOKING_STATUSES.RECEIVED:
      return "bg-[#ECFDF5] text-[#065F46] border border-[#059669]/25";
    case BOOKING_STATUSES.COMPLETED:
      return "bg-[#0F3D2E] text-white border border-[#0F3D2E]";
    case BOOKING_STATUSES.OVERDUE:
    case BOOKING_STATUSES.DAMAGED:
    case BOOKING_STATUSES.DECLINED:
    case BOOKING_STATUSES.CANCELLED:
      return "bg-[#FEE2E2] text-[#991B1B] border border-[#DC2626]/25";
    default:
      return "bg-[#F6F5F2] text-[#14171A] border border-[#E5E7EB]";
  }
}

export function getReturnDueAt(endDate: Date | string): Date {
  const d = new Date(endDate);
  if (Number.isNaN(d.getTime())) return new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function computeOverdueDays(
  returnDueAt: Date | string | undefined | null,
  returnedAt?: Date | string | undefined | null,
  now: Date = new Date()
): number {
  if (!returnDueAt) return 0;
  const due = new Date(returnDueAt);
  if (Number.isNaN(due.getTime())) return 0;
  const endRef = returnedAt ? new Date(returnedAt) : now;
  const diff = endRef.getTime() - due.getTime();
  if (diff <= 0) return 0;
  return Math.max(1, Math.ceil(diff / 86400000));
}

export function computeRentalDays(start: Date, end: Date): number {
  const s = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const e = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const diffDays = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export function formatShortDate(dateValue: string | Date | undefined | null): string {
  if (!dateValue) return "—";
  const d = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(dateValue: string | Date | undefined | null): string {
  if (!dateValue) return "—";
  const d = typeof dateValue === "string" ? new Date(dateValue) : dateValue;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function toDateInputValue(dateValue: string | Date | undefined | null): string {
  if (!dateValue) return "";
  if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    return dateValue.slice(0, 10);
  }
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

/** The calendar date as YYYY-MM-DD. toISOString() would shift it a day in Pakistan. */
export function toLocalDateString(value: Date | string): string {
  const d = new Date(value);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDateOnly(value: string | Date | undefined | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function rangesOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  const aS = new Date(aStart.getFullYear(), aStart.getMonth(), aStart.getDate()).getTime();
  const aE = new Date(aEnd.getFullYear(), aEnd.getMonth(), aEnd.getDate()).getTime();
  const bS = new Date(bStart.getFullYear(), bStart.getMonth(), bStart.getDate()).getTime();
  const bE = new Date(bEnd.getFullYear(), bEnd.getMonth(), bEnd.getDate()).getTime();
  return aS <= bE && aE >= bS;
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function generateBookingNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `RAR-${y}${m}${d}-${rand}`;
}

/** The three stages shown on the dashboards. Closed bookings (declined, cancelled) have none. */
export function bookingGroup(status: string): "pending" | "active" | "completed" | "closed" {
  const current = normalizeBookingStatus(status);
  if (current === BOOKING_STATUSES.WAITING_CONFIRMATION || current === BOOKING_STATUSES.WAITING_PAYMENT) return "pending";
  if (isCompletedBookingStatus(current)) return "completed";
  return isActiveLifecycleStatus(current) ? "active" : "closed";
}
