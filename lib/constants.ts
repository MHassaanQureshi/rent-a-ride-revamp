export const BOOKING_STATUSES = {
  WAITING_CONFIRMATION: "Booked Waiting for Confirmation",
  WAITING_PAYMENT: "Booked Waiting for initial Payment",
  ACCEPTED_WAITING_DELIVERY: "Accepted Waiting for Delivery",
  DELIVERED: "Delivered",
  RECEIVED: "received",
  ACTIVE: "Active / In Use",
  OVERDUE: "Overdue / Flagged",
  RETURNED: "Returned - Waiting for Owner Clearance",
  FLAGGED_ISSUE: "Flagged with Issue",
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
  BOOKING_STATUSES.RETURNED,
  BOOKING_STATUSES.FLAGGED_ISSUE,
];

export function normalizeBookingStatus(status: string): string {
  if (!status) return BOOKING_STATUSES.WAITING_CONFIRMATION;
  if (status === LEGACY_CANCELLED || status.toLowerCase() === "cancelled") {
    return BOOKING_STATUSES.CANCELLED;
  }
  return status;
}

export function isCancelledStatus(status: string): boolean {
  return status === BOOKING_STATUSES.CANCELLED || status === LEGACY_CANCELLED;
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
    s === BOOKING_STATUSES.FLAGGED_ISSUE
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
  [BOOKING_STATUSES.WAITING_CONFIRMATION]: "Waiting for Confirmation",
  [BOOKING_STATUSES.WAITING_PAYMENT]: "Waiting for Initial Payment",
  [BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY]: "Accepted · Waiting for Delivery",
  [BOOKING_STATUSES.DELIVERED]: "Delivered",
  [BOOKING_STATUSES.RECEIVED]: "Received",
  [BOOKING_STATUSES.ACTIVE]: "Active / In Use",
  [BOOKING_STATUSES.OVERDUE]: "Overdue / Flagged",
  [BOOKING_STATUSES.RETURNED]: "Returned — Waiting for Owner Clearance",
  [BOOKING_STATUSES.FLAGGED_ISSUE]: "Flagged with Issue",
  [BOOKING_STATUSES.COMPLETED]: "Completed",
  [BOOKING_STATUSES.DECLINED]: "Declined",
  [BOOKING_STATUSES.CANCELLED]: "Cancelled",
  [LEGACY_CANCELLED]: "Cancelled",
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

export function getStatusBadgeClass(status: string): string {
  const s = normalizeBookingStatus(status);
  switch (s) {
    case BOOKING_STATUSES.WAITING_CONFIRMATION:
      return "bg-[#2A2F36] text-[#F4F1EA] border border-[#3E4550]";
    case BOOKING_STATUSES.WAITING_PAYMENT:
      return "bg-[#F5C518]/20 text-[#7A5900] border border-[#F5C518]";
    case BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY:
    case BOOKING_STATUSES.DELIVERED:
      return "bg-[#1F7A4D]/15 text-[#175C3A] border border-[#1F7A4D]/40";
    case BOOKING_STATUSES.ACTIVE:
      return "bg-[#F5C518] text-[#0D0F12] border border-[#0D0F12]/20";
    case BOOKING_STATUSES.OVERDUE:
      return "bg-[#C2412D] text-[#F4F1EA] border border-[#9A3120]";
    case BOOKING_STATUSES.RETURNED:
      return "bg-[#F4F1EA] text-[#111418] border border-[#111418]";
    case BOOKING_STATUSES.FLAGGED_ISSUE:
      return "bg-[#D98A1F] text-[#0D0F12] border border-[#A6650D]";
    case BOOKING_STATUSES.COMPLETED:
      return "bg-[#0D0F12] text-[#F4F1EA] border border-[#0D0F12]";
    case BOOKING_STATUSES.RECEIVED:
      return "bg-[#1F7A4D] text-[#F4F1EA] border border-[#1F7A4D]";
    case BOOKING_STATUSES.DECLINED:
      return "bg-[#C2412D]/15 text-[#9A3120] border border-[#C2412D]/40";
    case BOOKING_STATUSES.CANCELLED:
      return "bg-[#C2412D]/10 text-[#9A3120] border border-[#C2412D]/30";
    default:
      return "bg-[#E9E4D8] text-[#111418] border border-[#D8D2C4]";
  }
}

export function getReturnDueAt(endDate: Date | string): Date {
  const d = new Date(endDate);
  if (Number.isNaN(d.getTime())) return new Date();
  // End of the return due day (23:59:59.999)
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
