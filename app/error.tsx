"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-xl w-full text-center border border-[#2C323A] rounded-[6px] p-10 sm:p-14 bg-[#161A1F]">
        <p className="poster-kicker text-[#C2412D] mb-3">Unexpected error</p>
        <h1 className="poster-h1 text-[#F4F1EA] mb-4">Something went wrong</h1>
        <div className="road-dash-h text-[#2C323A] my-8" />
        <p className="text-base text-[#A7ADB6] mb-8">
          We hit a bump loading this page. Please try again or return home.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[46px] px-6 py-2.5 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/"
            className="min-h-[46px] px-6 py-2.5 border border-[#434A54] hover:border-[#F5C518] text-[#F4F1EA] rounded-[6px] font-semibold text-sm transition-colors flex items-center justify-center"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
