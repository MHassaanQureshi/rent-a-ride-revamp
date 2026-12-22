"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Star, X } from "lucide-react";

function PanelShell({
  open,
  title,
  kicker,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  kicker: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[92] flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0D0F12]/75"
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
            className="relative z-10 w-full sm:max-w-md bg-[#F4F1EA] text-[#111418] border border-[#D8D2C4] rounded-t-[10px] sm:rounded-[6px] p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="poster-kicker text-[#5B616B]">{kicker}</p>
                <h3 className="poster-h3 text-[#111418] mt-1">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-[4px] border border-[#D8D2C4] hover:border-[#111418]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ClearancePanel({
  open,
  vehicleName,
  loading,
  mode = "complete",
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  loading: boolean;
  mode?: "complete" | "resolve";
  onClose: () => void;
  onSubmit: (payload: { note: string; finalPaymentConfirmed: boolean }) => void;
}) {
  const [note, setNote] = useState("");
  const [finalPaymentConfirmed, setFinalPaymentConfirmed] = useState(mode === "resolve");

  useEffect(() => {
    if (open) {
      setNote("");
      setFinalPaymentConfirmed(mode === "resolve");
    }
  }, [open, mode]);

  return (
    <PanelShell
      open={open}
      kicker={mode === "resolve" ? "Issue Resolution" : "Owner Clearance"}
      title={mode === "resolve" ? "Resolve & Complete" : "Clear & Complete Booking"}
      onClose={onClose}
    >
      <p className="text-sm text-[#5B616B] mb-5">
        Vehicle: <strong className="text-[#111418]">{vehicleName}</strong>. Completing this
        booking immediately frees the vehicle for new rentals.
      </p>

      <div className="space-y-4">
        <div>
          <label className="block poster-kicker text-[#5B616B] mb-1.5">
            {mode === "resolve" ? "Resolution note (optional)" : "Condition note (optional)"}
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Returned clean, fuel full, no damage."
            className="w-full p-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418] resize-none"
          />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer bg-white border border-[#D8D2C4] rounded-[4px] p-3">
          <input
            type="checkbox"
            checked={finalPaymentConfirmed}
            onChange={(e) => setFinalPaymentConfirmed(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#0D0F12]"
          />
          <span className="text-sm text-[#111418] font-medium">
            Final payment confirmed (remaining 50% balance paid)
          </span>
        </label>

        <div className="ticket-divider pt-4 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-5 rounded-[6px] border border-[#111418]/25 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onSubmit({ note: note.trim(), finalPaymentConfirmed })}
            className="min-h-[44px] px-5 rounded-[6px] bg-[#1F7A4D] hover:bg-[#175C3A] text-[#F4F1EA] text-sm font-bold disabled:opacity-50"
          >
            {loading
              ? "Saving..."
              : mode === "resolve"
              ? "Resolve & Complete"
              : "Clear & Complete"}
          </button>
        </div>
      </div>
    </PanelShell>
  );
}

export function FlagIssuePanel({
  open,
  vehicleName,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setErr("");
    }
  }, [open]);

  const handleConfirm = () => {
    if (reason.trim().length < 3) {
      setErr("Please write a short reason (at least 3 characters).");
      return;
    }
    onSubmit(reason.trim());
  };

  return (
    <PanelShell open={open} kicker="Owner Hold" title="Flag Issue" onClose={onClose}>
      <p className="text-sm text-[#5B616B] mb-4">
        Hold <strong className="text-[#111418]">{vehicleName}</strong> on{" "}
        <strong>Flagged with Issue</strong> until the problem is settled. The renter will see
        this reason note.
      </p>

      <div className="space-y-4">
        <div>
          <label className="block poster-kicker text-[#5B616B] mb-1.5">
            Reason *
          </label>
          <textarea
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setErr("");
            }}
            placeholder="Describe damage, missing balance, or other return issue..."
            className="w-full p-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418] resize-none"
          />
          {err && <p className="text-xs text-[#C2412D] mt-1">{err}</p>}
        </div>

        <div className="ticket-divider pt-4 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-5 rounded-[6px] border border-[#111418]/25 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirm}
            className="min-h-[44px] px-5 rounded-[6px] bg-[#D98A1F] hover:bg-[#BC7415] text-[#0D0F12] text-sm font-bold disabled:opacity-50"
          >
            {loading ? "Saving..." : "Flag Issue"}
          </button>
        </div>
      </div>
    </PanelShell>
  );
}

export function LateNotePanel({
  open,
  vehicleName,
  initialNote = "",
  initialEscalated = false,
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  initialNote?: string;
  initialEscalated?: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { note: string; escalated: boolean }) => void;
}) {
  const [note, setNote] = useState(initialNote);
  const [escalated, setEscalated] = useState(initialEscalated);

  useEffect(() => {
    if (open) {
      setNote(initialNote);
      setEscalated(initialEscalated);
    }
  }, [open, initialNote, initialEscalated]);

  return (
    <PanelShell open={open} kicker="Overdue Follow-up" title="Late-Return Note" onClose={onClose}>
      <p className="text-sm text-[#5B616B] mb-4">
        Record an update or escalate overdue booking for{" "}
        <strong className="text-[#111418]">{vehicleName}</strong>.
      </p>

      <div className="space-y-4">
        <div>
          <label className="block poster-kicker text-[#5B616B] mb-1.5">Note</label>
          <textarea
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Called renter, awaiting return confirmation..."
            className="w-full p-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418] resize-none"
          />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer bg-white border border-[#C2412D]/40 rounded-[4px] p-3">
          <input
            type="checkbox"
            checked={escalated}
            onChange={(e) => setEscalated(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#C2412D]"
          />
          <span className="text-sm text-[#9A3120] font-semibold">
            Mark this overdue booking as Escalated
          </span>
        </label>

        <div className="ticket-divider pt-4 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-5 rounded-[6px] border border-[#111418]/25 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onSubmit({ note: note.trim(), escalated })}
            className="min-h-[44px] px-5 rounded-[6px] bg-[#C2412D] hover:bg-[#A63523] text-[#F4F1EA] text-sm font-bold disabled:opacity-50"
          >
            {loading ? "Saving..." : "Save Note"}
          </button>
        </div>
      </div>
    </PanelShell>
  );
}

export function ReviewPanel({
  open,
  vehicleName,
  initialRating = 5,
  initialReview = "",
  loading,
  onClose,
  onSubmit,
}: {
  open: boolean;
  vehicleName: string;
  initialRating?: number;
  initialReview?: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (payload: { rating: number; review: string }) => void;
}) {
  const [rating, setRating] = useState(initialRating);
  const [review, setReview] = useState(initialReview);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setRating(initialRating || 5);
      setReview(initialReview || "");
      setErr("");
    }
  }, [open, initialRating, initialReview]);

  const handleSave = () => {
    if (review.trim().length < 3) {
      setErr("Please write a brief review (at least 3 characters).");
      return;
    }
    onSubmit({ rating, review: review.trim() });
  };

  return (
    <PanelShell open={open} kicker="Optional Feedback" title="Leave a Review" onClose={onClose}>
      <p className="text-sm text-[#5B616B] mb-4">
        Share your experience with <strong className="text-[#111418]">{vehicleName}</strong>.
      </p>

      <div className="space-y-4">
        <div>
          <p className="poster-kicker text-[#5B616B] mb-2">Rating</p>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                onClick={() => setRating(n)}
                aria-label={`Rate ${n} star${n === 1 ? "" : "s"}`}
                className="p-1.5 rounded-[4px] hover:bg-[#E9E4D8] transition-colors"
              >
                <Star
                  className={`w-6 h-6 ${
                    n <= rating ? "fill-[#F5C518] text-[#D9A700]" : "text-[#A7ADB6]"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block poster-kicker text-[#5B616B] mb-1.5">Review</label>
          <textarea
            rows={3}
            maxLength={1000}
            value={review}
            onChange={(e) => {
              setReview(e.target.value);
              setErr("");
            }}
            placeholder="How was the vehicle and handover?"
            className="w-full p-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418] resize-none"
          />
          {err && <p className="text-xs text-[#C2412D] mt-1">{err}</p>}
        </div>

        <div className="ticket-divider pt-4 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="min-h-[44px] px-5 rounded-[6px] border border-[#111418]/25 text-sm font-semibold"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleSave}
            className="min-h-[44px] px-5 rounded-[6px] bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] text-sm font-bold disabled:opacity-50"
          >
            {loading ? "Saving..." : "Submit Review"}
          </button>
        </div>
      </div>
    </PanelShell>
  );
}
