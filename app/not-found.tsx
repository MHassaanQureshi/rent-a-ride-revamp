import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-xl w-full text-center border border-[#2C323A] rounded-[6px] p-10 sm:p-14 bg-[#161A1F]">
        <p className="poster-kicker text-[#F5C518] mb-3">Route not found</p>
        <h1 className="font-display text-[clamp(5rem,18vw,10rem)] leading-none text-[#F4F1EA]">
          404
        </h1>
        <div className="road-dash-h text-[#2C323A] my-8" />
        <p className="text-base text-[#A7ADB6] mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="min-h-[46px] px-6 py-2.5 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            Back to Home
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/listing"
            className="min-h-[46px] px-6 py-2.5 border border-[#434A54] hover:border-[#F5C518] text-[#F4F1EA] rounded-[6px] font-semibold text-sm transition-colors flex items-center justify-center"
          >
            Browse Vehicles
          </Link>
        </div>
      </div>
    </div>
  );
}
