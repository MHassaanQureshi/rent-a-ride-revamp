import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ArrowRight } from "lucide-react";
import HeroShowcase from "./components/motion/HeroShowcase";
import ScrollReveal from "./components/motion/ScrollReveal";
import RoadProgressSteps from "./components/motion/RoadProgressSteps";

const WHY_ITEMS = [
  {
    num: "01",
    title: "Instant Booking",
    description: "Book your vehicle in seconds with our streamlined process",
  },
  {
    num: "02",
    title: "Secure & Safe",
    description: "All vehicles are insured and thoroughly maintained",
  },
  {
    num: "03",
    title: "24/7 Support",
    description: "Round-the-clock customer support for your convenience",
  },
  {
    num: "04",
    title: "Best Prices",
    description: "Competitive rates with no hidden fees",
  },
] as const;

export default async function Home() {
  const session = await getServerSession(authOptions);
  const isSignedIn = Boolean(session?.user?.id);

  return (
    <div className="w-full overflow-x-clip">
      {/* A: Framed Showroom Window Hero */}
      <HeroShowcase isSignedIn={isSignedIn} />

      {/* C: Why Choose Us? (Warm Paper) */}
      <section
        id="why-choose-us"
        className="bg-[#F4F1EA] text-[#111418] pt-20 md:pt-28 pb-20 md:pb-28 scroll-mt-24"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 pb-12 md:pb-16 border-b border-[#D8D2C4] items-end">
            <div className="lg:col-span-4">
              <ScrollReveal>
                <p className="poster-kicker text-[#5B616B]">02 / Why Choose Us</p>
              </ScrollReveal>
            </div>
            <div className="lg:col-span-8">
              <ScrollReveal variant="mask">
                <h2 className="poster-h2 text-[#111418] scroll-mt-24">
                  Why Choose Us?
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={0.08}>
                <p className="mt-4 text-base sm:text-lg text-[#5B616B] max-w-2xl leading-relaxed">
                  We provide the best car rental experience with unmatched service quality
                </p>
              </ScrollReveal>
            </div>
          </div>

          <div className="divide-y divide-[#D8D2C4]">
            {WHY_ITEMS.map((item, i) => (
              <ScrollReveal key={item.num} delay={i * 0.1}>
                <div className="poster-feature-row py-7 sm:py-9 px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                  <div className="sm:col-span-2 flex items-center gap-4">
                    <span className="poster-feature-num font-display text-4xl sm:text-5xl text-[#2A2F36]/40 leading-none">
                      {item.num}
                    </span>
                  </div>
                  <div className="sm:col-span-4">
                    <h3 className="poster-h3 text-[#111418]">{item.title}</h3>
                  </div>
                  <div className="sm:col-span-6">
                    <p className="text-base text-[#5B616B] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* D: How It Works (Tarmac Black, 3-column road line) */}
      <section
        id="how-it-works"
        className="bg-[#0D0F12] text-[#F4F1EA] pt-20 md:pt-28 pb-24 md:pb-32 scroll-mt-24"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-16 md:mb-20">
            <ScrollReveal>
              <p className="poster-kicker text-[#F5C518] mb-3">03 / The Road</p>
            </ScrollReveal>
            <ScrollReveal variant="mask">
              <h2 className="poster-h2 text-[#F4F1EA]">How It Works</h2>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <p className="mt-4 text-base sm:text-lg text-[#A7ADB6]">
                Get on the road in 3 simple steps
              </p>
            </ScrollReveal>
          </div>

          <RoadProgressSteps />
        </div>
      </section>

      {/* E: Ready to Start Your Journey? (Lane Yellow Band) */}
      <section className="bg-[#F5C518] text-[#0D0F12] py-20 md:py-28 scroll-mt-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8">
              <ScrollReveal>
                <p className="poster-kicker text-[#0D0F12]/70 mb-3">04 / Start Driving</p>
              </ScrollReveal>
              <ScrollReveal variant="mask">
                <h2 className="poster-h1 text-[#0D0F12] leading-[0.94]">
                  Ready to Start Your Journey?
                </h2>
              </ScrollReveal>
              <ScrollReveal delay={0.08}>
                <p className="mt-5 text-base sm:text-lg text-[#0D0F12]/80 max-w-xl leading-relaxed">
                  Join thousands of satisfied customers who trust us for their transportation needs
                </p>
              </ScrollReveal>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3 lg:justify-end">
              <ScrollReveal variant="pop" delay={0.1} className="w-full sm:w-auto">
                <Link
                  href="/listing"
                  className="group w-full sm:w-auto min-h-[50px] px-7 py-3 bg-[#0D0F12] hover:bg-[#1E232B] text-[#F4F1EA] rounded-[6px] font-bold text-base transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  Browse Vehicles
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </ScrollReveal>

              {!isSignedIn && (
                <ScrollReveal variant="pop" delay={0.2} className="w-full sm:w-auto">
                  <Link
                    href="/auth/register"
                    className="w-full sm:w-auto min-h-[50px] px-7 py-3 bg-transparent hover:bg-[#0D0F12]/10 text-[#0D0F12] border-2 border-[#0D0F12] rounded-[6px] font-bold text-base transition-colors flex items-center justify-center whitespace-nowrap"
                  >
                    Become a Provider
                  </Link>
                </ScrollReveal>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
