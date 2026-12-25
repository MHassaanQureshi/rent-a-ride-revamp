"use client";

import React, { useState } from "react";

type Sides = Record<string, string> | null;
type Photos = { pickup: Sides; return: Sides; owner: Sides; damage: string[] };

/** All evidence for one dispute, loaded only when the admin asks for it. */
export default function DisputePhotos({ bookingId }: { bookingId: string }) {
  const [photos, setPhotos] = useState<Photos | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");

  const load = async () => {
    setState("loading");
    const res = await fetch(`/api/admin/disputes/${bookingId}`).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    setPhotos(data);
    setState(data ? "idle" : "failed");
  };

  if (!photos) {
    return (
      <div className="mt-4">
        <button
          type="button"
          onClick={load}
          disabled={state === "loading"}
          className="min-h-[44px] rounded-full border border-[#E5E7EB] px-5 text-sm font-bold text-[#14171A] disabled:opacity-60"
        >
          {state === "loading" ? "Loading photos…" : "Show photos"}
        </button>
        {state === "failed" && <p className="mt-2 text-sm text-[#991B1B]">The photos could not be loaded. Try again.</p>}
      </div>
    );
  }

  const groups: Array<[string, string[]]> = [
    ["Pickup (renter)", Object.values(photos.pickup || {})],
    ["Return (renter)", Object.values(photos.return || {})],
    ["Return (owner)", Object.values(photos.owner || {})],
    ["Reported damage", photos.damage],
  ];

  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      {groups.map(([label, images]) => (
        <div key={label}>
          <p className="mb-1.5 text-xs font-bold text-[#64748B]">{label}</p>
          {images.length === 0 ? (
            <p className="text-sm text-[#64748B]">No photos.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {images.map((image, index) => (
                <img
                  key={index}
                  src={image}
                  alt={`${label} ${index + 1}`}
                  className="h-28 w-full rounded-[12px] border border-[#E5E7EB] object-cover"
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
