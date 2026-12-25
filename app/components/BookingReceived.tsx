"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import StatusBadge from "./StatusBadge";
import ConfirmModal from "./ConfirmModal";
import { ClearancePanel, FlagIssuePanel, LateNotePanel, ReturnVerificationSheet, ReviewPanel } from "./PostReceivedPanels";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";
import BookingChat from "./BookingChat";
import {
  BOOKING_STATUSES,
  formatDateTime,
  formatShortDate,
  isCancelledStatus,
  isDeletableBookingStatus,
  bookingGroup,
  normalizeBookingStatus,
} from "@/lib/constants";
import { providerNet } from "@/lib/bookingRules";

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
  priceBreakdown?: { providerFee?: number };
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
  providerReceivedBackAt?: string;
  pickupProof?: any;
  returnProof?: any;
  issueFlag?: {
    active?: boolean;
    reason?: string;
    resolutionNote?: string;
  };
}

export default function BookingReceived({
  onStatsChange,
  initialFilter = "all",
}: {
  onStatsChange?: () => void;
  /** "all", an exact status, or a group from the summary such as "group:active". */
  initialFilter?: string;
}) {
  const { success: toastSuccess, error: toastError } = useToast();
  const { formatPrice } = useCurrency();
  const [bookingsList, setBookingsList] = useState<BookingType[]>([]);
  const [statusFilter, setStatusFilter] = useState(initialFilter);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<BookingType | null>(null);
  const [clearanceTarget, setClearanceTarget] = useState<{
    booking: BookingType;
    mode: "complete" | "resolve";
  } | null>(null);
  const [flagTarget, setFlagTarget] = useState<BookingType | null>(null);
  const [lateNoteTarget, setLateNoteTarget] = useState<BookingType | null>(null);
  const [verificationTarget, setVerificationTarget] = useState<BookingType | null>(null);
  // The list has no photos; get them when the return check opens.
  const openVerification = async (booking: BookingType) => {
    setVerificationTarget(booking);
    const res = await fetch(`/api/bookings/${booking._id}`).catch(() => null);
    const full = res?.ok ? await res.json().catch(() => null) : null;
    if (!full) {
      toastError("The pickup and return photos could not be loaded.");
      return;
    }
    setVerificationTarget((current) =>
      current?._id === booking._id
        ? { ...current, pickupProof: full.pickupProof, returnProof: full.returnProof }
        : current
    );
  };
  const [reviewTarget, setReviewTarget] = useState<BookingType | null>(null);
  const [chatTarget, setChatTarget] = useState<BookingType | null>(null);

  const fetchReceived = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const qs =
        statusFilter !== "all" && !statusFilter.startsWith("group:")
          ? `?status=${encodeURIComponent(statusFilter)}`
          : "";
      const res = await fetch(`/api/bookings/byid${qs}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setErrorMsg(data?.error?.message || "Failed to load received bookings.");
        setBookingsList([]);
        return;
      }
      const list: BookingType[] = Array.isArray(data) ? data : [];
      setBookingsList(
        statusFilter.startsWith("group:")
          ? list.filter((item) => `group:${bookingGroup(item.Delivery_status)}` === statusFilter)
          : list
      );
    } catch {
      setErrorMsg("Unable to load received bookings.");
      setBookingsList([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchReceived();
  }, [fetchReceived]);

  const ownShare = (booking: BookingType) =>
    booking.priceBreakdown?.providerFee ? (
      <span className="block text-xs font-medium text-[#526072]">You get {formatPrice(providerNet(booking))}</span>
    ) : null;

  const callAction = async (
    id: string,
    endpoint: string,
    body?: Record<string, unknown>,
    fallbackMsg = "Booking updated."
  ) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/bookings/${id}/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess(data?.message || fallbackMsg);
        fetchReceived();
        onStatsChange?.();
        return true;
      } else {
        toastError(data?.error?.message || "Booking not updated.");
        return false;
      }
    } catch {
      toastError("Failed to update booking.");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      const res = await fetch(`/api/bookings/${deleteTarget._id}?as=provider`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        toastSuccess("Booking deleted.");
        setBookingsList((prev) => prev.filter((b) => b._id !== deleteTarget._id));
        onStatsChange?.();
      } else {
        toastError(data?.error?.message || "Booking not deleted.");
      }
    } catch {
      toastError("Failed to delete booking.");
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  };

  const renderActions = (booking: BookingType, mobile = false) => {
    const norm = normalizeBookingStatus(booking.Delivery_status);
    const canAccept = norm === BOOKING_STATUSES.WAITING_CONFIRMATION;
    const canReject =
      norm === BOOKING_STATUSES.WAITING_CONFIRMATION ||
      norm === BOOKING_STATUSES.WAITING_PAYMENT;
    const canConfirm = norm === BOOKING_STATUSES.WAITING_PAYMENT;
    const canViewSlip =
      norm !== BOOKING_STATUSES.DECLINED &&
      !isCancelledStatus(norm) &&
      norm !== BOOKING_STATUSES.WAITING_CONFIRMATION;
    const canMarkReturned =
      norm === BOOKING_STATUSES.RETURNED && !booking.providerReceivedBackAt;
    const canToggleBalance =
      norm === BOOKING_STATUSES.ACTIVE ||
      norm === BOOKING_STATUSES.OVERDUE ||
      norm === BOOKING_STATUSES.RETURNED;
    const isOverdue = norm === BOOKING_STATUSES.OVERDUE;
    const isReturned = norm === BOOKING_STATUSES.RETURNED;
    const isFlagged = norm === BOOKING_STATUSES.FLAGGED_ISSUE;
    const isCompleted = norm === BOOKING_STATUSES.COMPLETED;
    const canDelete = isDeletableBookingStatus(norm);

    const btnSize = mobile ? "min-h-[42px] px-3 py-2 w-full" : "px-2.5 py-1.5";
    const disabled = busyId === booking._id;

    return (
      <div className={mobile ? "grid grid-cols-1 sm:grid-cols-2 gap-2" : "flex flex-wrap gap-1.5"}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setChatTarget(booking)}
          className={`${btnSize} border border-[#0F3D2E] text-[#0F3D2E] bg-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
        >
          Message
        </button>
        {canAccept && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              callAction(booking._id, "accept")
            }
            className={`${btnSize} bg-[#1F7A4D] hover:bg-[#175C3A] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Accept
          </button>
        )}
        {canReject && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              callAction(booking._id, "decline")
            }
            className={`${btnSize} border border-[#C2412D] text-[#C2412D] hover:bg-[#C2412D] hover:text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Reject
          </button>
        )}
        {canViewSlip && (
          <Link
            href={`/dashboard/slipshow/${booking._id}`}
            className={`${btnSize} border border-[#C3CEDB] text-[#14171A] hover:bg-[#EAF0F7] rounded-[10px] text-xs font-bold text-center inline-flex items-center justify-center`}
          >
            view slip
          </Link>
        )}
        {canConfirm && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              callAction(booking._id, "status", {
                status: BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY,
              })
            }
            className={`${btnSize} bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Confirm Booking
          </button>
        )}
        {canMarkReturned && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              callAction(
                booking._id,
                "received-back",
                undefined,
                "Vehicle marked as returned."
              )
            }
            className={`${btnSize} bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Yes, I Received It Back
          </button>
        )}
        {isOverdue && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setLateNoteTarget(booking)}
            className={`${btnSize} border border-[#C2412D] text-[#9A3120] hover:bg-[#C2412D]/10 rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Late Note / Escalate
          </button>
        )}
        {isReturned && (
          <>
            {booking.providerReceivedBackAt && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => openVerification(booking)}
                className={`${btnSize} border border-[#0F3D2E] text-[#0F3D2E] bg-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
              >
                Return Check
              </button>
            )}
            {booking.providerReceivedBackAt && <button
              type="button"
              disabled={disabled}
              onClick={() => setClearanceTarget({ booking, mode: "complete" })}
              className={`${btnSize} bg-[#1F7A4D] hover:bg-[#175C3A] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
            >
              Clear &amp; Complete Booking
            </button>}
            {booking.providerReceivedBackAt && <button
              type="button"
              disabled={disabled}
              onClick={() => setFlagTarget(booking)}
              className={`${btnSize} bg-[#D98A1F] hover:bg-[#BC7415] text-[#0D0F12] rounded-[10px] text-xs font-bold disabled:opacity-50`}
            >
              Flag Issue
            </button>}
          </>
        )}
        {isFlagged && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setClearanceTarget({ booking, mode: "resolve" })}
            className={`${btnSize} bg-[#1F7A4D] hover:bg-[#175C3A] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Resolve &amp; Complete
          </button>
        )}
        {isCompleted && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setReviewTarget(booking)}
            className={`${btnSize} border border-[#0F3D2E] text-[#0F3D2E] bg-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Review Renter
          </button>
        )}
        {canToggleBalance && (
          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              callAction(booking._id, "balance", {
                remainingBalanceStatus:
                  booking.remainingBalanceStatus === "paid" ? "due" : "paid",
              })
            }
            className={`${btnSize} border border-[#2A2F36]/30 text-[#14171A] hover:bg-[#EAF0F7] rounded-[10px] text-[11px] font-semibold disabled:opacity-50`}
          >
            {booking.remainingBalanceStatus === "paid" ? "50% Paid ✓" : "Mark 50% Paid"}
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setDeleteTarget(booking)}
            className={`${btnSize} bg-[#C2412D] hover:bg-[#A63523] text-white rounded-[10px] text-xs font-bold disabled:opacity-50`}
          >
            Delete
          </button>
        )}
      </div>
    );
  };

  return (
    <section id="receive" className="scroll-mt-24">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-semibold text-[#526072]">Incoming Requests</p>
          <h2 className="text-lg sm:text-xl font-bold text-[#14171A] mt-1">
            Bookings You Have Received
          </h2>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter received bookings by status"
          className="min-h-[40px] px-3 rounded-[10px] border border-[#DDE5EE] bg-white text-sm font-medium text-[#14171A]"
        >
          <option value="all">All Statuses</option>
          <option value="group:pending">To confirm or pay</option>
          <option value="group:active">In progress</option>
          <option value="group:completed">All completed</option>
          <option value={BOOKING_STATUSES.WAITING_CONFIRMATION}>Waiting for Confirmation</option>
          <option value={BOOKING_STATUSES.WAITING_PAYMENT}>Waiting for Initial Payment</option>
          <option value={BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY}>
            Accepted · Waiting for Delivery
          </option>
          <option value={BOOKING_STATUSES.ACTIVE}>Active / In Use</option>
          <option value={BOOKING_STATUSES.OVERDUE}>Overdue / Flagged</option>
          <option value={BOOKING_STATUSES.RETURNED}>
            Returned — Waiting for Owner Clearance
          </option>
          <option value={BOOKING_STATUSES.FLAGGED_ISSUE}>Flagged with Issue</option>
          <option value={BOOKING_STATUSES.COMPLETED}>Completed</option>
          <option value={BOOKING_STATUSES.DECLINED}>Declined</option>
          <option value={BOOKING_STATUSES.CANCELLED}>Cancelled</option>
        </select>
      </div>

      {loading ? (
        <div className="h-44 bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] animate-pulse" />
      ) : errorMsg ? (
        <div className="bg-white border border-[#C2412D]/40 rounded-[14px] p-6 text-sm text-[#9A3120]">
          {errorMsg}
        </div>
      ) : bookingsList.length === 0 ? (
        <div className="bg-white border border-dashed border-[#DDE5EE] rounded-[14px] p-10 text-center">
          <p className="text-base text-[#526072]">No booking requests found.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0F3D2E] text-white text-[11px] uppercase tracking-widest">
                  <th className="p-3.5 font-semibold">Renter</th>
                  <th className="p-3.5 font-semibold">Contact</th>
                  <th className="p-3.5 font-semibold">Vehicle &amp; Timeline</th>
                  <th className="p-3.5 font-semibold">Total</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDE5EE] text-sm">
                {bookingsList.map((booking) => {
                  const norm = normalizeBookingStatus(booking.Delivery_status);
                  const isOverdue = norm === BOOKING_STATUSES.OVERDUE;
                  const isFlagged = norm === BOOKING_STATUSES.FLAGGED_ISSUE;
                  return (
                    <tr
                      key={booking._id}
                      className={`align-top hover:bg-[#F1F5F9]/50 transition-colors ${
                        isOverdue
                          ? "bg-[#C2412D]/[0.04]"
                          : isFlagged
                          ? "bg-[#D98A1F]/[0.05]"
                          : ""
                      }`}
                    >
                      <td className="p-3.5">
                        <p className="font-bold text-[#14171A]">{booking.name}</p>
                        <p className="text-xs text-[#526072]">{booking.email}</p>
                        <p className="text-xs text-[#526072] mt-0.5">{booking.address}</p>
                      </td>
                      <td className="p-3.5 whitespace-nowrap font-medium text-[#14171A]">
                        {booking.phone}
                      </td>
                      <td className="p-3.5 space-y-1">
                        <p className="font-bold text-[#14171A]">{booking.vehicle_name}</p>
                        <p className="text-xs text-[#526072]">
                          {formatShortDate(booking.startDate)} – {formatShortDate(booking.endDate)}
                        </p>
                        {booking.receivedAt && (
                          <p className="text-[11px] text-[#526072]">
                            Picked up: {formatDateTime(booking.receivedAt)}
                          </p>
                        )}
                        {booking.returnedAt && (
                          <p className="text-[11px] text-[#14171A] font-medium">
                            Returned: {formatDateTime(booking.returnedAt)}
                          </p>
                        )}
                        {booking.completedAt && (
                          <p className="text-[11px] text-[#1F7A4D] font-medium">
                            Completed: {formatDateTime(booking.completedAt)}
                          </p>
                        )}
                        {booking.conditionNote && (
                          <p className="text-[11px] text-[#526072] italic">
                            Note: {booking.conditionNote}
                          </p>
                        )}
                        {booking.lateReturnNote && (
                          <p className="text-[11px] text-[#9A3120] font-medium">
                            Late note: {booking.lateReturnNote}
                          </p>
                        )}
                        {booking.issueFlag?.reason && isFlagged && (
                          <p className="text-[11px] text-[#7A4B00] font-medium">
                            Issue: {booking.issueFlag.reason}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5 whitespace-nowrap">
                        <p className="font-bold text-[#14171A]">
                          {formatPrice(Number(booking.totalprice || 0))}
                          {ownShare(booking)}
                        </p>
                        {(norm === BOOKING_STATUSES.ACTIVE ||
                          norm === BOOKING_STATUSES.OVERDUE ||
                          norm === BOOKING_STATUSES.RETURNED ||
                          norm === BOOKING_STATUSES.FLAGGED_ISSUE) && (
                          <p
                            className={`text-[10px] font-bold uppercase mt-1 ${
                              booking.remainingBalanceStatus === "paid"
                                ? "text-[#1F7A4D]"
                                : "text-[#9A3120]"
                            }`}
                          >
                            50% {booking.remainingBalanceStatus === "paid" ? "paid" : "due"}
                          </p>
                        )}
                      </td>
                      <td className="p-3.5">
                        <StatusBadge
                          status={norm}
                          overdueDays={booking.overdueDays}
                          escalated={booking.escalated}
                        />
                      </td>
                      <td className="p-3.5 min-w-[200px]">{renderActions(booking, false)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Ticket Cards */}
          <div className="lg:hidden space-y-4">
            {bookingsList.map((booking) => {
              const norm = normalizeBookingStatus(booking.Delivery_status);
              const isOverdue = norm === BOOKING_STATUSES.OVERDUE;
              const isFlagged = norm === BOOKING_STATUSES.FLAGGED_ISSUE;

              return (
                <div
                  key={booking._id}
                  className={`bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] p-5 space-y-4 ${
                    isOverdue
                      ? "border-l-4 border-l-[#C2412D]"
                      : isFlagged
                      ? "border-l-4 border-l-[#D98A1F]"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-base text-[#14171A]">
                        {booking.vehicle_name}
                      </h3>
                      <p className="text-xs text-[#526072]">
                        {formatShortDate(booking.startDate)} – {formatShortDate(booking.endDate)}
                      </p>
                    </div>
                    <span className="font-display text-2xl text-[#14171A]">
                      {formatPrice(Number(booking.totalprice || 0))}
                      {ownShare(booking)}
                    </span>
                  </div>

                  <StatusBadge
                    status={norm}
                    overdueDays={booking.overdueDays}
                    escalated={booking.escalated}
                  />

                  <div className="ticket-divider pt-3 text-sm space-y-1">
                    <p>
                      <span className="text-[#526072]">Name:</span>{" "}
                      <span className="font-semibold">{booking.name}</span>
                    </p>
                    <p>
                      <span className="text-[#526072]">Email:</span> {booking.email}
                    </p>
                    <p>
                      <span className="text-[#526072]">Phone:</span> {booking.phone}
                    </p>
                    <p>
                      <span className="text-[#526072]">Address:</span> {booking.address}
                    </p>
                    {booking.returnedAt && (
                      <p className="text-xs font-medium text-[#14171A] pt-1">
                        Returned: {formatDateTime(booking.returnedAt)}
                      </p>
                    )}
                    {booking.lateReturnNote && (
                      <p className="text-xs text-[#9A3120] font-medium pt-1">
                        Late note: {booking.lateReturnNote}
                      </p>
                    )}
                    {booking.issueFlag?.reason && isFlagged && (
                      <p className="text-xs text-[#7A4B00] font-medium pt-1">
                        Issue: {booking.issueFlag.reason}
                      </p>
                    )}
                  </div>

                  <div className="ticket-divider pt-3">{renderActions(booking, true)}</div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <BookingChat
        open={Boolean(chatTarget)}
        bookingId={chatTarget?._id || ""}
        vehicleName={chatTarget?.vehicle_name || "Booking"}
        onClose={() => setChatTarget(null)}
      />

      <ReviewPanel
        open={Boolean(reviewTarget)}
        vehicleName={reviewTarget?.name || "Renter"}
        loading={Boolean(busyId)}
        onClose={() => setReviewTarget(null)}
        onSubmit={async ({ rating, review }) => {
          if (!reviewTarget) return;
          setBusyId(reviewTarget._id);
          try {
            const res = await fetch("/api/reviews/renter", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ booking_id: reviewTarget._id, rating, review }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
              toastSuccess("Renter review saved.");
              setReviewTarget(null);
              fetchReceived();
            } else {
              toastError(data?.error?.message || "Could not save review.");
            }
          } catch {
            toastError("Could not save review.");
          } finally {
            setBusyId(null);
          }
        }}
      />

      <ReturnVerificationSheet
        open={Boolean(verificationTarget)}
        vehicleName={verificationTarget?.vehicle_name || ""}
        returnedAt={verificationTarget?.returnedAt}
        loading={Boolean(busyId)}
        pickupProof={verificationTarget?.pickupProof}
        returnProof={verificationTarget?.returnProof}
        onClose={() => setVerificationTarget(null)}
        onClearBooking={async (payload) => {
          if (!verificationTarget) return;
          const ok = await callAction(verificationTarget._id, "clear", {
            conditionNote: payload.conditionNote,
            finalPaymentConfirmed: payload.finalPaymentConfirmed,
          });
          if (ok) setVerificationTarget(null);
        }}
        onReportDamage={async (payload) => {
          if (!verificationTarget) return;
          const ok = await callAction(verificationTarget._id, "damage", payload);
          if (ok) setVerificationTarget(null);
        }}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete this booking request?"
        description={`Remove ${deleteTarget?.vehicle_name || "this booking"} from your received list?`}
        confirmLabel="Delete"
        danger
        loading={Boolean(busyId)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ClearancePanel
        open={Boolean(clearanceTarget)}
        vehicleName={clearanceTarget?.booking.vehicle_name || ""}
        mode={clearanceTarget?.mode || "complete"}
        loading={Boolean(busyId)}
        onClose={() => setClearanceTarget(null)}
        onSubmit={async ({ note, finalPaymentConfirmed }) => {
          if (!clearanceTarget) return;
          const ok =
            clearanceTarget.mode === "resolve"
              ? await callAction(clearanceTarget.booking._id, "resolve", {
                  resolutionNote: note,
                  finalPaymentConfirmed,
                })
              : await callAction(clearanceTarget.booking._id, "complete", {
                  conditionNote: note,
                  finalPaymentConfirmed,
                });
          if (ok) setClearanceTarget(null);
        }}
      />

      <FlagIssuePanel
        open={Boolean(flagTarget)}
        vehicleName={flagTarget?.vehicle_name || ""}
        loading={Boolean(busyId)}
        onClose={() => setFlagTarget(null)}
        onSubmit={async (reason) => {
          if (!flagTarget) return;
          const ok = await callAction(flagTarget._id, "flag-issue", { reason });
          if (ok) setFlagTarget(null);
        }}
      />

      <LateNotePanel
        open={Boolean(lateNoteTarget)}
        vehicleName={lateNoteTarget?.vehicle_name || ""}
        initialNote={lateNoteTarget?.lateReturnNote || ""}
        initialEscalated={Boolean(lateNoteTarget?.escalated)}
        loading={Boolean(busyId)}
        onClose={() => setLateNoteTarget(null)}
        onSubmit={async ({ note, escalated }) => {
          if (!lateNoteTarget) return;
          const ok = await callAction(lateNoteTarget._id, "late-note", { note, escalated });
          if (ok) setLateNoteTarget(null);
        }}
      />
    </section>
  );
}
