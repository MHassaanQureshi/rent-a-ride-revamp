"use client";

import React, { useEffect, useMemo, useState } from "react";
import BottomSheet from "./motion/BottomSheet";

export default function OwnerCalendar({
  open,
  vehicleId,
  vehicleName,
  onClose,
}: {
  open: boolean;
  vehicleId: string;
  vehicleName: string;
  onClose: () => void;
}) {
  const [month, setMonth] = useState(() => new Date());
  const [blocked, setBlocked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch(`/api/vehicles/${vehicleId}/availability`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setBlocked(Array.isArray(data?.blockedDates) ? data.blockedDates : []))
      .catch(() => setBlocked([]));
  }, [open, vehicleId]);

  const days = useMemo(() => {
    const year = month.getFullYear();
    const first = new Date(year, month.getMonth(), 1);
    const start = new Date(year, month.getMonth(), 1 - first.getDay());
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }, [month]);

  const dateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

  const toggle = async (date: Date) => {
    if (date.getMonth() !== month.getMonth()) return;
    const key = dateKey(date);
    const isBlocked = blocked.includes(key);
    setSaving(true);
    try {
      const response = await fetch(`/api/vehicles/${vehicleId}/blocked-dates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dates: [key], action: isBlocked ? "unblock" : "block" }),
      });
      const data = await response.json().catch(() => null);
      if (response.ok) setBlocked(Array.isArray(data?.blockedDates) ? data.blockedDates : blocked);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Vehicle calendar" kicker={vehicleName} maxWidthClass="md:max-w-[620px]">
      <div className="flex items-center justify-between mb-4">
        <button type="button" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() - 1, 1))} className="h-11 w-11 rounded-full border border-[#E5E7EB]">‹</button>
        <p className="font-display text-lg">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <button type="button" onClick={() => setMonth((value) => new Date(value.getFullYear(), value.getMonth() + 1, 1))} className="h-11 w-11 rounded-full border border-[#E5E7EB]">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
          <span key={label} className="text-center text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{label}</span>
        ))}
        {days.map((date) => {
          const key = dateKey(date);
          const isBlocked = blocked.includes(key);
          const outside = date.getMonth() !== month.getMonth();
          return (
            <button
              key={key}
              type="button"
              disabled={outside || saving}
              onClick={() => toggle(date)}
              className={`h-11 rounded-[10px] text-xs font-bold ${outside ? "opacity-25" : isBlocked ? "bg-[#E5E7EB] text-[#64748B]" : "border border-[#E5E7EB] text-[#14171A] hover:bg-[#ECFDF5]"}`}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
