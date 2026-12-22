"use client";

import React from "react";
import { AlertTriangle, Check } from "lucide-react";
import {
  BOOKING_STATUSES,
  STATUS_DISPLAY_LABELS,
  getStatusBadgeClass,
  normalizeBookingStatus,
} from "@/lib/constants";

interface StatusBadgeProps {
  status: string;
  overdueDays?: number;
  escalated?: boolean;
}

export default function StatusBadge({
  status,
  overdueDays = 0,
  escalated = false,
}: StatusBadgeProps) {
  const norm = normalizeBookingStatus(status);
  const label = STATUS_DISPLAY_LABELS[norm] || norm;

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[3px] text-[11px] font-bold uppercase tracking-wider ${getStatusBadgeClass(
          norm
        )}`}
      >
        {norm === BOOKING_STATUSES.OVERDUE && (
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        )}
        {norm === BOOKING_STATUSES.COMPLETED && (
          <Check className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{label}</span>
      </span>

      {norm === BOOKING_STATUSES.OVERDUE && overdueDays > 0 && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase tracking-wider bg-[#C2412D]/15 text-[#9A3120] border border-[#C2412D]/40">
          Overdue by {overdueDays} {overdueDays === 1 ? "day" : "days"}
        </span>
      )}

      {escalated && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase tracking-wider bg-[#0D0F12] text-[#F5C518] border border-[#F5C518]/60">
          Escalated
        </span>
      )}
    </span>
  );
}
