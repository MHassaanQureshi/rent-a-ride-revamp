"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertTriangle,
  CalendarDays,
  Car,
  Check,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  ListChecks,
  Plus,
  Star,
  XCircle,
} from "lucide-react";
import DashboardShell, {
  DashboardCard,
  StatCards,
  StatusOverview,
  SummarySkeleton,
  useDashboardTab,
  type DashboardTab,
} from "@/app/components/DashboardShell";
import AddSlip from "@/app/components/AddDoc";
import StatusBadge from "@/app/components/StatusBadge";
import BookingTimeline from "@/app/components/BookingTimeline";
import ConfirmModal from "@/app/components/ConfirmModal";
import { ReviewPanel } from "@/app/components/PostReceivedPanels";
import { useToast } from "@/app/components/ToastProvider";
import { useCurrency } from "@/app/components/CurrencyProvider";
import ProofSheet, { ProofPayload } from "@/app/components/ProofSheet";
import BookingChat from "@/app/components/BookingChat";
import {
  BOOKING_STATUSES,
  bookingGroup,
  formatDateTime,
  formatShortDate,
  isDeletableBookingStatus,
  normalizeBookingStatus,
} from "@/lib/constants";
import { PAYABLE_STATUSES, isDemoPaymentEnabled } from "@/lib/bookingRules";

interface BookingType {
  _id: string;
  bookingNumber?: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  Vehicle_id: string;
  startDate: string;
  endDate: string;
  totalprice: number;
  paymentmethod: string;
  Delivery_status: string;
  vehicle_name: string;
  hasDocuments?: boolean;
  receivedAt?: string;
  returnDueAt?: string;
  returnedAt?: string;
  completedAt?: string;
  remainingBalanceStatus?: "due" | "paid";
  overdueFlaggedAt?: string;
  overdueDays?: number;
  lateReturnNote?: string;
  escalated?: boolean;
  conditionNote?: string;
  issueFlag?: {
    active?: boolean;
    reason?: string;
    flaggedAt?: string;
    resolvedAt?: string;
    resolutionNote?: string;
  };
  userReview?: { rating: number; review: string } | null;
  paymentState?: "unpaid" | "held_in_escrow" | "released_to_owner" | "refunded" | "partial_deduction";
  lateFeePreview?: number;
}

const TABS: DashboardTab[] = [
  { key: "summary", label: "Summary", icon: LayoutDashboard },
  { key: "all", label: "All bookings", icon: ListChecks },
  { key: "upcoming", label: "Upcoming", icon: Clock },
  { key: "active", label: "In progress", icon: Car },
  { key: "past", label: "Completed", icon: CheckCircle2 },
  { key: "cancelled", label: "Closed", icon: XCircle },
];
const DUE_SOON_DAYS = 7;

export default function UserDashboardPage() {
  return (
    <Suspense fallback={null}>
      <UserDashboard />
    </Suspense>
  );
}

function UserDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const { formatPrice } = useCurrency();

  const [bookings, setBookings] = useState<BookingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { tab: activeTab, openTab } = useDashboardTab(TABS);
  const [busy, setBusy] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    type: "cancel" | "delete";
    id: string;
    vehicleName: string;
  }>({ open: false, type: "cancel", id: "", vehicleName: "" });

  const [reviewTarget, setReviewTarget] = useState<BookingType | null>(null);
  const [cancelPreview, setCancelPreview] = useState<{
    policy: string;
    refundPercent: number;
    refundAmount: number;
    paid: boolean;
  } | null>(null);
  const [proofTarget, setProofTarget] = useState<{
    booking: BookingType;
    mode: "pickup" | "return";
  } | null>(null);
  const [chatTarget, setChatTarget] = useState<BookingType | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/dashboard/user");
    }
  }, [status, router]);

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bookings/my");
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/auth/login?callbackUrl=/dashboard/user");
          return;
        }
        setErrorMsg(data?.error?.message || "Failed to load your bookings.");
        setBookings([]);
        return;
      }
      setBookings(Array.isArray(data) ? data : []);
    } catch {
      setErrorMsg("Network error while loading your bookings.");
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (status === "authenticated") {
      fetchBookings();
    }
  }, [status, fetchBookings]);

  const grouped = useMemo(() => {
    const inGroup = (group: string) => bookings.filter((b) => bookingGroup(b.Delivery_status) === group);
    return { upcoming: inGroup("pending"), active: inGroup("active"), past: inGroup("completed"), cancelled: inGroup("closed") };
  }, [bookings]);
  const filteredBookings = grouped[activeTab as keyof typeof grouped] || bookings;
  const dueSoon = grouped.active.filter((b) => {
    if (b.returnedAt) return false;
    const due = new Date(b.returnDueAt || b.endDate).getTime();
    return due <= Date.now() + DUE_SOON_DAYS * 86_400_000;
  }).length;

  const callBookingAction = async (
    id: string,
    endpoint: string,
    body?: Record<string, unknown>,
    fallbackMsg = "Booking updated."
  ) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${id}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess(data?.message || fallbackMsg);
        fetchBookings();
      } else {
        toastError(data?.error?.message || "Booking not updated.");
      }
    } catch {
      toastError("Failed to update booking.");
    } finally {
      setBusy(false);
      setConfirmState((p) => ({ ...p, open: false }));
    }
  };

  const payDemo = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: id, provider: "demo" }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess("Payment held safely.");
        fetchBookings();
      } else {
        toastError(data?.error?.message || "Payment could not be started.");
      }
    } catch {
      toastError("Payment could not be started.");
    } finally {
      setBusy(false);
    }
  };

  const deleteBooking = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${id}?as=renter`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess("Booking deleted.");
        setBookings((prev) => prev.filter((b) => b._id !== id));
      } else {
        toastError(data?.error?.message || "Booking not deleted.");
      }
    } catch {
      toastError("Failed to delete booking.");
    } finally {
      setBusy(false);
      setConfirmState((p) => ({ ...p, open: false }));
    }
  };

  const handleSubmitReview = async (payload: { rating: number; review: string }) => {
    if (!reviewTarget) return;
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: reviewTarget._id,
          rating: payload.rating,
          review: payload.review,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess("Review saved!");
        setReviewTarget(null);
        fetchBookings();
      } else {
        toastError(data?.error?.message || "Could not save review.");
      }
    } catch {
      toastError("Failed to save review.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DashboardShell
        title={session?.user?.name ? `${session.user.name.split(" ")[0]}'s dashboard` : "Dashboard"}
        tabs={TABS}
        tab={activeTab}
        onTab={openTab}
        action={
          <Link
            href="/listing"
            className="shrink-0 min-h-[44px] px-4 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Book
          </Link>
        }
      >
            {(loading || status === "loading") && activeTab === "summary" ? (
              <SummarySkeleton />
            ) : loading || status === "loading" ? (
              <div className="space-y-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-44 bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] animate-pulse" />
                ))}
              </div>
            ) : errorMsg ? (
              <div className="bg-[#0F3D2E] text-white rounded-[14px] p-10 text-center">
                <p className="text-base mb-4">{errorMsg}</p>
                <button
                  type="button"
                  onClick={fetchBookings}
                  className="min-h-[44px] px-6 bg-[#0F3D2E] text-white rounded-[14px] font-bold text-sm"
                >
                  Try again
                </button>
              </div>
            ) : activeTab === "summary" ? (
              <>
                <StatCards
                  cards={[
                    { value: grouped.past.length, label: "completed", note: "all time", tone: "green", icon: Check, onClick: () => openTab("past") },
                    { value: grouped.active.length, label: "in progress", note: "accepted or on the road", tone: "blue", icon: Car, onClick: () => openTab("active") },
                    { value: grouped.upcoming.length, label: "upcoming", note: "to confirm or pay", tone: "purple", icon: Plus, onClick: () => openTab("upcoming") },
                    { value: dueSoon, label: "due back", note: `within ${DUE_SOON_DAYS} days or late`, tone: "gray", icon: CalendarDays, onClick: () => openTab("active") },
                  ]}
                />
                <div className="grid gap-4 lg:gap-6 md:grid-cols-2 md:items-start">
                  <StatusOverview
                    unit={grouped.upcoming.length + grouped.active.length + grouped.past.length === 1 ? "booking" : "bookings"}
                    slices={[
                      { label: "Upcoming", value: grouped.upcoming.length, color: "#C9D1DB", onClick: () => openTab("upcoming") },
                      { label: "In progress", value: grouped.active.length, color: "#2F80ED", onClick: () => openTab("active") },
                      { label: "Completed", value: grouped.past.length, color: "#4BCE97", onClick: () => openTab("past") },
                    ]}
                  />
                  <DashboardCard title="Recent bookings">
                    {bookings.length === 0 ? (
                      <p className="mt-3 text-sm text-[#526072]">You have no bookings yet. Your trips will appear here.</p>
                    ) : (
                      <ul className="mt-2 divide-y divide-[#E8EDF3]">
                        {bookings.slice(0, 5).map((booking) => (
                          <li key={booking._id}>
                            <button type="button" onClick={() => openTab("all")} className="w-full py-3 text-left hover:bg-[#F6F9FC]">
                              <span className="flex items-baseline justify-between gap-3">
                                <span className="font-semibold truncate">{booking.vehicle_name}</span>
                                <span className="shrink-0 text-sm font-semibold">{formatPrice(Number(booking.totalprice || 0))}</span>
                              </span>
                              <span className="block text-xs text-[#526072] mt-0.5 mb-1.5">
                                {formatShortDate(booking.startDate)} – {formatShortDate(booking.endDate)}
                              </span>
                              <StatusBadge status={booking.Delivery_status} overdueDays={booking.overdueDays} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </DashboardCard>
                </div>
              </>
            ) : filteredBookings.length === 0 ? (
              <div className="bg-white border border-dashed border-[#DDE5EE] rounded-[14px] p-12 text-center">
                <p className="text-base text-[#526072] mb-5">
                  Nothing here yet.
                </p>
                <Link
                  href="/listing"
                  className="min-h-[46px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-[14px] font-bold text-sm inline-flex items-center transition-colors"
                >
                  Browse Vehicles
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredBookings.map((booking) => {
                  const norm = normalizeBookingStatus(booking.Delivery_status);
                  const isOverdue = norm === BOOKING_STATUSES.OVERDUE;
                  const isFlagged = norm === BOOKING_STATUSES.FLAGGED_ISSUE;
                  const isActive = norm === BOOKING_STATUSES.ACTIVE;
                  const isReturned = norm === BOOKING_STATUSES.RETURNED;
                  const isCompleted = norm === BOOKING_STATUSES.COMPLETED;

                  const isCancelable =
                    norm === BOOKING_STATUSES.WAITING_CONFIRMATION ||
                    norm === BOOKING_STATUSES.WAITING_PAYMENT ||
                    norm === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY;
                  const isReceivable =
                    norm === BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY ||
                    norm === BOOKING_STATUSES.DELIVERED;
                  const isReturnable = isActive || isOverdue;
                  const isDeletable = isDeletableBookingStatus(norm);

                  const accentBorder = isOverdue
                    ? "border-l-4 border-l-[#C2412D]"
                    : isFlagged
                    ? "border-l-4 border-l-[#D98A1F]"
                    : isActive
                    ? "border-l-4 border-l-[#1D63D8]"
                    : "";

                  return (
                    <article
                      key={booking._id}
                      className={`bg-white border border-[#DDE5EE] ${accentBorder} rounded-[14px] p-5 sm:p-6 space-y-5`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-2">
                          <h3 className="text-base sm:text-lg font-bold text-[#14171A]">{booking.vehicle_name}</h3>
                          <StatusBadge
                            status={norm}
                            overdueDays={booking.overdueDays}
                            escalated={booking.escalated}
                          />
                          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            booking.paymentState === "held_in_escrow"
                              ? "bg-[#ECFDF5] text-[#065F46]"
                              : booking.paymentState === "released_to_owner"
                                ? "bg-[#0F3D2E] text-white"
                                : booking.paymentState === "refunded"
                                  ? "bg-[#FEF3C7] text-[#92400E]"
                                  : "bg-[#F6F5F2] text-[#64748B]"
                          }`}>
                            {(booking.paymentState || "unpaid").replaceAll("_", " ")}
                          </span>
                          {booking.bookingNumber && (
                            <p className="text-xs font-mono text-[#526072]">
                              Ref: {booking.bookingNumber}
                            </p>
                          )}
                        </div>
                        <div className="sm:text-right">
                          <p className="text-xs font-semibold text-[#526072]">Total Amount</p>
                          <p className="text-xl sm:text-2xl font-bold text-[#14171A] leading-none mt-0.5">
                            {formatPrice(Number(booking.totalprice || 0))}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm ticket-divider pt-4">
                        <div>
                          <span className="block text-xs text-[#526072]">Rental Period</span>
                          <span className="font-semibold text-[#14171A]">
                            {formatShortDate(booking.startDate)} – {formatShortDate(booking.endDate)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-[#526072]">Customer</span>
                          <span className="font-semibold text-[#14171A]">{booking.name}</span>
                        </div>
                        <div>
                          <span className="block text-xs text-[#526072]">Contact</span>
                          <span className="font-semibold text-[#14171A]">{booking.phone}</span>
                        </div>
                      </div>

                      {(isActive || isOverdue || isReturned || isFlagged || isCompleted) && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs bg-[#F1F5F9]/65 border border-[#DDE5EE] rounded-[10px] p-3.5">
                          <div>
                            <span className="block text-[#526072]">Picked up</span>
                            <span className="font-semibold text-[#14171A]">
                              {formatDateTime(booking.receivedAt)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[#526072]">
                              {booking.returnedAt ? "Returned on" : "Return due"}
                            </span>
                            <span className="font-semibold text-[#14171A]">
                              {booking.returnedAt
                                ? formatDateTime(booking.returnedAt)
                                : formatDateTime(booking.returnDueAt || booking.endDate)}
                            </span>
                          </div>
                          <div>
                            <span className="block text-[#526072]">Remaining 50% balance</span>
                            <span
                              className={`font-bold uppercase tracking-wider ${
                                booking.remainingBalanceStatus === "paid"
                                  ? "text-[#1F7A4D]"
                                  : "text-[#9A3120]"
                              }`}
                            >
                              {booking.remainingBalanceStatus === "paid"
                                ? "Remaining 50% paid"
                                : "Remaining 50% due"}
                            </span>
                          </div>
                        </div>
                      )}

                      {isReturned && (
                        <p className="text-xs font-semibold text-[#14171A] bg-[#EAF0F7] border border-[#DDE5EE] rounded-[10px] px-3.5 py-2.5">
                          Waiting for owner clearance.
                        </p>
                      )}

                      {isOverdue && booking.lateReturnNote && (
                        <div className="flex items-start gap-2 text-xs text-[#9A3120] bg-[#C2412D]/10 border border-[#C2412D]/30 rounded-[10px] px-3.5 py-2.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block">Late-return note:</strong>
                            {booking.lateReturnNote}
                          </div>
                        </div>
                      )}
                      {isOverdue && typeof booking.lateFeePreview === "number" && (
                        <p className="rounded-[12px] border border-[#DC2626]/20 bg-[#FEE2E2] px-3 py-2 text-xs font-bold text-[#991B1B]">
                          Late fee preview: {formatPrice(booking.lateFeePreview)}
                        </p>
                      )}

                      {isFlagged && (
                        <div className="flex items-start gap-2 text-xs text-[#7A4B00] bg-[#D98A1F]/15 border border-[#D98A1F]/50 rounded-[10px] px-3.5 py-2.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <div>
                            <strong className="block">On hold — Flagged with Issue:</strong>
                            {booking.issueFlag?.reason || "Owner is reviewing this return."}
                          </div>
                        </div>
                      )}

                      {isCompleted && booking.conditionNote && (
                        <p className="text-xs text-[#526072] bg-[#F1F5F9] border border-[#DDE5EE] rounded-[10px] px-3.5 py-2.5">
                          <strong className="text-[#14171A]">Owner note:</strong>{" "}
                          {booking.conditionNote}
                        </p>
                      )}

                      <div className="ticket-divider pt-4">
                        <BookingTimeline
                          status={norm}
                          hasDocuments={booking.hasDocuments}
                          overdueFlaggedAt={booking.overdueFlaggedAt}
                          hadIssue={Boolean(booking.issueFlag?.flaggedAt)}
                        />
                      </div>

                      <div className="ticket-divider pt-4 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 [&>*]:w-full sm:[&>*]:w-auto">
                        {norm === BOOKING_STATUSES.WAITING_PAYMENT && (
                          <AddSlip
                            booking_id={booking._id}
                            Vehicle_id={booking.Vehicle_id}
                            onUploaded={fetchBookings}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setChatTarget(booking)}
                          className="min-h-[42px] px-4 py-2 border border-[#0F3D2E] text-[#0F3D2E] rounded-[10px] text-sm font-semibold"
                        >
                          Message
                        </button>
                        {booking.hasDocuments && (
                          <Link
                            href={`/dashboard/slipshow/${booking._id}`}
                            className="min-h-[42px] px-4 py-2 border border-[#C3CEDB] text-[#14171A] hover:bg-[#EAF0F7] rounded-[10px] text-sm font-semibold inline-flex items-center justify-center transition-colors"
                          >
                            View Documents
                          </Link>
                        )}
                        {isReceivable && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setProofTarget({ booking, mode: "pickup" })}
                            className="min-h-[42px] px-4 py-2 bg-[#1F7A4D] hover:bg-[#175C3A] text-white rounded-[10px] text-sm font-semibold transition-colors"
                          >
                            I Received the Vehicle
                          </button>
                        )}
                        {isReturnable && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setProofTarget({ booking, mode: "return" })}
                            className="min-h-[42px] px-4 py-2 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-[10px] text-sm font-semibold transition-colors"
                          >
                            Mark Trip Complete / Returned
                          </button>
                        )}
                        {(booking.paymentState || "unpaid") === "unpaid" && PAYABLE_STATUSES.includes(norm) && isDemoPaymentEnabled() && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => payDemo(booking._id)}
                            className="min-h-[42px] px-4 py-2 bg-[#10B981] hover:bg-[#059669] text-white rounded-[10px] text-sm font-semibold"
                          >
                            Pay (Demo)
                          </button>
                        )}
                        {isCompleted && (
                          <button
                            type="button"
                            onClick={() => setReviewTarget(booking)}
                            className="min-h-[42px] px-4 py-2 border border-[#C3CEDB] text-[#14171A] hover:bg-[#EAF0F7] rounded-[10px] text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Star className="w-3.5 h-3.5" />
                            {booking.userReview ? "Edit review" : "Leave a review"}
                          </button>
                        )}
                        {isCancelable && (
                          <button
                            type="button"
                            onClick={() =>
                              {
                                setCancelPreview(null);
                                fetch(`/api/bookings/${booking._id}/cancel-preview`)
                                  .then((response) => response.ok ? response.json() : null)
                                  .then((data) => setCancelPreview(data))
                                  .catch(() => setCancelPreview(null));
                                setConfirmState({
                                  open: true,
                                  type: "cancel",
                                  id: booking._id,
                                  vehicleName: booking.vehicle_name,
                                });
                              }
                            }
                            className="min-h-[42px] px-4 py-2 border border-[#C2412D] text-[#C2412D] hover:bg-[#C2412D] hover:text-white rounded-[10px] text-sm font-semibold transition-colors"
                          >
                            Cancel
                          </button>
                        )}
                        {isDeletable && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                open: true,
                                type: "delete",
                                id: booking._id,
                                vehicleName: booking.vehicle_name,
                              })
                            }
                            className="min-h-[42px] px-4 py-2 bg-[#C2412D] hover:bg-[#A63523] text-white rounded-[10px] text-sm font-semibold transition-colors"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
      </DashboardShell>

      <ConfirmModal
        open={confirmState.open}
        title={
          confirmState.type === "cancel" ? "Cancel this booking?" : "Delete this booking?"
        }
        description={
          confirmState.type === "cancel"
            ? cancelPreview
              ? `${confirmState.vehicleName} · ${cancelPreview.policy} policy${!cancelPreview.paid ? " · nothing has been charged" : ` · refund ${formatPrice(cancelPreview.refundAmount)} (${cancelPreview.refundPercent}% of the rental and platform fee, plus your full deposit)`}`
              : `Are you sure you want to cancel your booking for ${confirmState.vehicleName}?`
            : `This removes ${confirmState.vehicleName} from your booking list.`
        }
        confirmLabel={confirmState.type === "cancel" ? "Yes, Cancel" : "Delete"}
        danger
        loading={busy}
        onConfirm={() => {
          if (confirmState.type === "cancel") {
            callBookingAction(confirmState.id, "cancel", { confirmed: true }, "Booking cancelled.");
          } else {
            deleteBooking(confirmState.id);
          }
        }}
        onCancel={() => setConfirmState((p) => ({ ...p, open: false }))}
      />

      <BookingChat
        open={Boolean(chatTarget)}
        bookingId={chatTarget?._id || ""}
        vehicleName={chatTarget?.vehicle_name || "Booking"}
        onClose={() => setChatTarget(null)}
      />

      <ProofSheet
        open={Boolean(proofTarget)}
        mode={proofTarget?.mode || "pickup"}
        vehicleName={proofTarget?.booking.vehicle_name || ""}
        loading={busy}
        onClose={() => setProofTarget(null)}
        onSubmit={(proof: ProofPayload) => {
          if (!proofTarget) return;
          callBookingAction(
            proofTarget.booking._id,
            proofTarget.mode === "pickup" ? "received" : "returned",
            { ...proof },
            proofTarget.mode === "pickup"
              ? "Booking is now Active / In Use."
              : "Marked as returned — waiting for owner confirmation."
          );
          setProofTarget(null);
        }}
      />

      <ReviewPanel
        open={Boolean(reviewTarget)}
        vehicleName={reviewTarget?.vehicle_name || ""}
        initialRating={reviewTarget?.userReview?.rating || 5}
        initialReview={reviewTarget?.userReview?.review || ""}
        loading={busy}
        onClose={() => setReviewTarget(null)}
        onSubmit={handleSubmitReview}
      />
    </>
  );
}
