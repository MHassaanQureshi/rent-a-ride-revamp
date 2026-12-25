import React from "react";

export default function Loader() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="w-full min-h-[36vh] flex flex-col items-center justify-center gap-3 px-4 py-16"
    >
      <div className="flex items-center gap-2">
        <span className="w-2.5 h-2.5 rounded-full bg-[#0F3D2E] animate-pulse" />
        <span
          className="w-2.5 h-2.5 rounded-full bg-[#0F3D2E]/50 animate-pulse"
          style={{ animationDelay: "150ms" }}
        />
        <span
          className="w-2.5 h-2.5 rounded-full bg-[#0F3D2E]/25 animate-pulse"
          style={{ animationDelay: "300ms" }}
        />
      </div>
      <p className="showroom-kicker">Loading</p>
    </div>
  );
}
