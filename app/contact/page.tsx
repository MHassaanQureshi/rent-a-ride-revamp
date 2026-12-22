import type { Metadata } from "next";
import Link from "next/link";
import ScrollReveal from "../components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Contact / Help",
  description: "Contact and support details for Rent A Ride.",
};

export default function ContactPage() {
  return (
    <div className="w-full overflow-x-clip">
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 md:pt-36 pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal>
            <p className="poster-kicker text-[#F5C518] mb-3">Support</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="poster-h1 text-[#F4F1EA]">Contact / Help</h1>
          </ScrollReveal>
          <p className="mt-4 text-base text-[#A7ADB6] max-w-xl">
            Official contact details and support hours will be added here by the owner.
          </p>
        </div>
      </section>

      <section className="bg-[#F4F1EA] text-[#111418] py-16 md:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {[
              { label: "01 / Phone", value: "[To be provided by the owner]" },
              { label: "02 / Email", value: "[To be provided by the owner]" },
              { label: "03 / Address", value: "[To be provided by the owner]" },
              { label: "04 / Support Hours", value: "[To be provided by the owner]" },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white border border-[#D8D2C4] rounded-[6px] p-6"
              >
                <p className="poster-kicker text-[#5B616B] mb-2">{item.label}</p>
                <p className="text-base font-semibold text-[#111418]">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 pt-8 border-t border-dashed border-[#D8D2C4] max-w-4xl">
            <p className="text-sm text-[#5B616B] mb-4">
              Looking for a vehicle or managing an existing booking?
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/listing"
                className="min-h-[44px] px-5 py-2.5 bg-[#0D0F12] text-[#F4F1EA] rounded-[6px] text-sm font-bold inline-flex items-center hover:bg-[#2A2F36] transition-colors"
              >
                Browse Vehicles
              </Link>
              <Link
                href="/dashboard/user"
                className="min-h-[44px] px-5 py-2.5 border border-[#111418]/30 text-[#111418] rounded-[6px] text-sm font-semibold inline-flex items-center hover:bg-[#E9E4D8] transition-colors"
              >
                My Bookings
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
