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
    <div className="min-h-[82vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-md w-full text-center bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10">
        <p className="showroom-kicker text-[#DC2626] mb-2">Unexpected error</p>
        <h1 className="showroom-h2 text-[#14171A] mb-3">Something went wrong</h1>
        <p className="text-base text-[#64748B] mb-8">
          We hit a snag loading this page. Please try again or return home.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="min-h-[48px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Try again
          </button>
          <Link
            href="/"
            className="min-h-[48px] px-6 border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full font-semibold text-sm inline-flex items-center justify-center transition-colors"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
