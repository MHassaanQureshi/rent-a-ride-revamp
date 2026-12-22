import React from "react";

export default function Loader() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="w-full min-h-[40vh] flex flex-col items-center justify-center gap-4 px-4 py-16"
    >
      <div className="flex items-center gap-2">
        <span className="w-6 h-[3px] bg-[#F5C518] animate-pulse" />
        <span className="w-6 h-[3px] bg-[#F5C518]/60 animate-pulse" style={{ animationDelay: "150ms" }} />
        <span className="w-6 h-[3px] bg-[#F5C518]/30 animate-pulse" style={{ animationDelay: "300ms" }} />
      </div>
      <p className="poster-kicker text-[#5B616B]">Loading</p>
    </div>
  );
}
