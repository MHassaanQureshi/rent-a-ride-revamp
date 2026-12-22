import type { Metadata } from "next";
import ScrollReveal from "../components/motion/ScrollReveal";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions for Rent A Ride.",
};

export default function TermsPage() {
  return (
    <div className="w-full overflow-x-clip">
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 md:pt-36 pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal>
            <p className="poster-kicker text-[#F5C518] mb-3">Legal</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="poster-h1 text-[#F4F1EA]">Terms &amp; Conditions</h1>
          </ScrollReveal>
        </div>
      </section>

      <section className="bg-[#F4F1EA] text-[#111418] py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="bg-white border border-dashed border-[#D8D2C4] rounded-[6px] p-8 sm:p-10">
            <p className="poster-kicker text-[#5B616B] mb-3">Placeholder</p>
            <h2 className="poster-h3 text-[#111418] mb-4">
              Content to be provided by the owner
            </h2>
            <p className="text-base text-[#5B616B] leading-relaxed">
              The official Terms &amp; Conditions, cancellation rules, deposit policies, and
              rental agreements for Rent A Ride will be published here once supplied by the
              owner.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
