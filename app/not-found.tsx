import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[82vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-md w-full text-center bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10">
        <p className="showroom-kicker mb-2">Page not found</p>
        <h1 className="font-display text-[clamp(4.5rem,18vw,7rem)] leading-none text-[#0F3D2E]">
          404
        </h1>
        <p className="text-base text-[#64748B] mt-4 mb-8">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="min-h-[48px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            Back to Home
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/listing"
            className="min-h-[48px] px-6 border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full font-semibold text-sm inline-flex items-center justify-center transition-colors"
          >
            Browse Vehicles
          </Link>
        </div>
      </div>
    </div>
  );
}
