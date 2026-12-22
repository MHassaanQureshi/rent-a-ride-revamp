"use client";

import React from "react";
import { AlertTriangle, Check } from "lucide-react";
import {
  BOOKING_STATUSES,
  isCancelledStatus,
  normalizeBookingStatus,
} from "@/lib/constants";

interface BookingTimelineProps {
  status: string;
  hasDocuments?: boolean;
  overdueFlaggedAt?: string;
  hadIssue?: boolean;
}

export default function BookingTimeline({
  status,
  hasDocuments = false,
  overdueFlaggedAt,
  hadIssue = false,
}: BookingTimelineProps) {
  const s = normalizeBookingStatus(status);
  const declined = s === BOOKING_STATUSES.DECLINED;
  const cancelled = isCancelledStatus(s);

  if (declined || cancelled) {
    return (
      <div className="py-3 px-4 rounded-[6px] border border-[#C2412D]/40 bg-[#C2412D]/10 text-[#9A3120] text-sm font-medium">
        Booking {declined ? "declined by provider" : "cancelled"} — no further steps required.
      </div>
    );
  }

  const steps: Array<{ key: string; label: string; warn?: boolean }> = [
    { key: "requested", label: "Requested" },
    { key: "accepted", label: "Accepted" },
    { key: "documents", label: "Docs uploaded" },
    { key: "confirmed", label: "Confirmed" },
    { key: "received", label: "Received" },
    { key: "active", label: "Active / In Use" },
  ];

  if (s === BOOKING_STATUSES.OVERDUE || Boolean(overdueFlaggedAt)) {
    steps.push({ key: "overdue", label: "Overdue", warn: true });
  }

  steps.push({ key: "returned", label: "Returned" });

  if (s === BOOKING_STATUSES.FLAGGED_ISSUE || hadIssue) {
    steps.push({ key: "flagged", label: "Flagged Issue", warn: true });
  } else {
    steps.push({ key: "clearance", label: "Clearance" });
  }

  steps.push({ key: "completed", label: "Completed" });

  const getCurrentKey = () => {
    switch (s) {
      case BOOKING_STATUSES.WAITING_CONFIRMATION:
        return "requested";
      case BOOKING_STATUSES.WAITING_PAYMENT:
        return hasDocuments ? "documents" : "accepted";
      case BOOKING_STATUSES.ACCEPTED_WAITING_DELIVERY:
      case BOOKING_STATUSES.DELIVERED:
        return "confirmed";
      case BOOKING_STATUSES.RECEIVED:
        return "received";
      case BOOKING_STATUSES.ACTIVE:
        return "active";
      case BOOKING_STATUSES.OVERDUE:
        return "overdue";
      case BOOKING_STATUSES.RETURNED:
        return "returned";
      case BOOKING_STATUSES.FLAGGED_ISSUE:
        return "flagged";
      case BOOKING_STATUSES.COMPLETED:
        return "completed";
      default:
        return "requested";
    }
  };

  const currentKey = getCurrentKey();
  const currentIdx = Math.max(
    0,
    steps.findIndex((st) => st.key === currentKey)
  );

  return (
    <ol className="flex flex-col md:flex-row md:items-start gap-2.5 md:gap-0 w-full overflow-x-auto pb-1">
      {steps.map((step, idx) => {
        const isCompletedAll = s === BOOKING_STATUSES.COMPLETED;
        const done = isCompletedAll || idx < currentIdx;
        const active = !isCompletedAll && idx === currentIdx;

        return (
          <li
            key={step.key}
            className="flex md:flex-col md:flex-1 items-center gap-2.5 md:gap-1.5 relative min-w-[72px]"
          >
            {idx < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`hidden md:block absolute top-3 left-1/2 w-full h-[2px] ${
                  done ? "bg-[#F5C518]" : "bg-[#D8D2C4]"
                }`}
              />
            )}

            <span
              className={`relative z-10 w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                active && step.warn
                  ? "bg-[#C2412D] border-[#C2412D] text-[#F4F1EA]"
                  : done && step.warn
                  ? "bg-[#D98A1F] border-[#D98A1F] text-[#0D0F12]"
                  : done
                  ? "bg-[#1F7A4D] border-[#1F7A4D] text-[#F4F1EA]"
                  : active
                  ? "bg-[#F5C518] border-[#F5C518] text-[#0D0F12]"
                  : "bg-[#F4F1EA] border-[#D8D2C4] text-[#5B616B]"
              }`}
            >
              {active && step.warn ? (
                <AlertTriangle className="w-3 h-3" />
              ) : done ? (
                <Check className="w-3 h-3" />
              ) : (
                idx + 1
              )}
            </span>

            <span
              className={`text-[11px] leading-tight md:text-center ${
                active && step.warn
                  ? "text-[#9A3120] font-bold"
                  : active
                  ? "text-[#111418] font-bold"
                  : done
                  ? "text-[#1F7A4D] font-medium"
                  : "text-[#5B616B]"
              }`}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
