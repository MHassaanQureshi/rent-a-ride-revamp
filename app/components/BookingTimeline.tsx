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
  overdueAt?: string;
  overdueFlaggedAt?: string;
  providerReceivedBackAt?: string;
  hadDamage?: boolean;
  hadIssue?: boolean;
}

export default function BookingTimeline({
  status,
  hasDocuments = false,
  overdueAt,
  overdueFlaggedAt,
  providerReceivedBackAt,
  hadDamage = false,
  hadIssue = false,
}: BookingTimelineProps) {
  const s = normalizeBookingStatus(status);
  const declined = s === BOOKING_STATUSES.DECLINED;
  const cancelled = isCancelledStatus(s);

  if (declined || cancelled) {
    return (
      <div className="py-3 px-4 rounded-[14px] border border-[#DC2626]/25 bg-[#FEE2E2] text-[#991B1B] text-sm font-medium">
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
    { key: "active", label: "Active" },
  ];

  if (s === BOOKING_STATUSES.OVERDUE || Boolean(overdueAt || overdueFlaggedAt)) {
    steps.push({ key: "overdue", label: "Overdue", warn: true });
  }

  steps.push({ key: "returned", label: "Returned" });
  steps.push({ key: "owner_confirm", label: "Owner check" });

  if (s === BOOKING_STATUSES.DAMAGED || hadDamage || hadIssue) {
    steps.push({ key: "damaged", label: "Damaged / Review", warn: true });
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
        return providerReceivedBackAt ? "owner_confirm" : "returned";
      case BOOKING_STATUSES.DAMAGED:
        return "damaged";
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
    <ol className="flex flex-col md:flex-row md:items-start gap-2.5 md:gap-0 w-full overflow-x-auto no-scrollbar pb-1">
      {steps.map((step, idx) => {
        const isCompletedAll = s === BOOKING_STATUSES.COMPLETED;
        const done = isCompletedAll || idx < currentIdx;
        const active = !isCompletedAll && idx === currentIdx;

        return (
          <li
            key={step.key}
            className="flex md:flex-col md:flex-1 items-center gap-2.5 md:gap-1.5 relative min-w-[68px]"
          >
            {idx < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`hidden md:block absolute top-3 left-1/2 w-full h-[2px] ${
                  done ? "bg-[#0F3D2E]" : "bg-[#E5E7EB]"
                }`}
              />
            )}

            <span
              className={`relative z-10 w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                active && step.warn
                  ? "bg-[#DC2626] border-[#DC2626] text-white"
                  : done && step.warn
                  ? "bg-[#D97706] border-[#D97706] text-white"
                  : done
                  ? "bg-[#059669] border-[#059669] text-white"
                  : active
                  ? "bg-[#0F3D2E] border-[#0F3D2E] text-white"
                  : "bg-white border-[#E5E7EB] text-[#64748B]"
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
                  ? "text-[#DC2626] font-bold"
                  : active
                  ? "text-[#0F3D2E] font-bold"
                  : done
                  ? "text-[#059669] font-medium"
                  : "text-[#64748B]"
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
