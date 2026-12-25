import type { Metadata } from "next";
import ScrollReveal from "../components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for Rent A Ride.",
};

export default function TermsPage() {
  return (
    <div className="w-full bg-white text-[#14171A] pt-24 md:pt-32 pb-16 md:pb-24 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <ScrollReveal>
            <p className="showroom-kicker mb-2">Legal</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="showroom-h1 text-[#14171A]">Terms &amp; Conditions</h1>
          </ScrollReveal>
        </div>

        <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[24px] p-8 sm:p-10">
          <p className="showroom-kicker mb-2">Placeholder</p>
          <h2 className="showroom-h3 text-[#14171A] mb-3">
            Content to be provided by the owner
          </h2>
          <p className="text-base text-[#64748B] leading-relaxed">
            The official Terms &amp; Conditions, cancellation rules, deposit policies, and
            damage settlement guidelines for Rent A Ride will be published here once supplied
            by the owner.
          </p>
        </div>
      </div>
    </div>
  );
}
