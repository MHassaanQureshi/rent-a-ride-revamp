import type { Metadata } from "next";
import Link from "next/link";
import ScrollReveal from "../components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Contact / Help",
  description: "Contact and support details for Rent A Ride.",
};

export default function ContactPage() {
  return (
    <div className="w-full bg-white text-[#14171A] pt-24 md:pt-32 pb-16 md:pb-24 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <ScrollReveal>
            <p className="showroom-kicker mb-2">Support</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="showroom-h1 text-[#14171A]">Contact / Help</h1>
          </ScrollReveal>
          <p className="mt-3 text-base text-[#64748B]">
            Official contact details and support hours will be added here by the owner.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: "Phone", value: "[To be provided by the owner]" },
            { label: "Email", value: "[To be provided by the owner]" },
            { label: "Address", value: "[To be provided by the owner]" },
            { label: "Support Hours", value: "[To be provided by the owner]" },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[24px] p-6"
            >
              <p className="showroom-kicker mb-2">{item.label}</p>
              <p className="text-base font-semibold text-[#14171A]">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/listing"
            className="min-h-[48px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold inline-flex items-center justify-center transition-colors"
          >
            Browse Vehicles
          </Link>
          <Link
            href="/dashboard/user"
            className="min-h-[48px] px-6 border border-[#0F3D2E] text-[#0F3D2E] hover:bg-[#ECFDF5] rounded-full text-sm font-semibold inline-flex items-center justify-center transition-colors"
          >
            My Bookings
          </Link>
        </div>
      </div>
    </div>
  );
}
