import type { Metadata } from "next";
import Link from "next/link";
import ScrollReveal from "../components/motion/ScrollReveal";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description:
    "Your trusted partner for hassle-free, affordable, and convenient vehicle rentals.",
};

const WHY_ABOUT = [
  {
    num: "01",
    title: "Variety",
    description:
      "A diverse fleet to suit every need and budget. From bikes to luxury cars, we have it all.",
  },
  {
    num: "02",
    title: "Convenience",
    description:
      "Quick online booking and flexible pick-up/drop-off locations for your ease.",
  },
  {
    num: "03",
    title: "Reliability",
    description:
      "Well-maintained, clean vehicles you can count on for every journey.",
  },
  {
    num: "04",
    title: "Customer First",
    description: "Friendly support ready to assist you anytime, anywhere.",
  },
] as const;

const VALUES = [
  {
    num: "01",
    title: "Transparency",
    description: "No hidden fees, no surprises. What you see is what you get.",
  },
  {
    num: "02",
    title: "Community",
    description:
      "Building lasting relationships with our customers and partners.",
  },
  {
    num: "03",
    title: "Excellence",
    description:
      "Committed to providing the highest quality service every time.",
  },
] as const;

export default function About() {
  return (
    <div className="w-full overflow-x-clip bg-white text-[#14171A]">
      {/* Centred White Header */}
      <section className="pt-24 md:pt-32 pb-12 md:pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <ScrollReveal>
            <p className="showroom-kicker mb-3">About</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="showroom-h1 text-[#14171A]">
              Welcome to Rent A Ride
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <p className="mt-4 text-base sm:text-lg text-[#64748B] leading-relaxed">
              Your trusted partner for hassle-free, affordable, and convenient vehicle rentals.
              Whether you need a reliable ride for a day, a week, or longer, we&apos;re here to get you moving smoothly and safely.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Our Mission (Warm Stone panel quote) */}
      <section className="pb-16 md:pb-24 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1200px] mx-auto bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-7 sm:p-12 md:p-16">
          <ScrollReveal>
            <p className="showroom-kicker mb-3">Our Mission</p>
          </ScrollReveal>
          <ScrollReveal delay={0.06}>
            <p className="font-display text-2xl sm:text-3xl md:text-[2rem] leading-[1.45] text-[#14171A]">
              At <span className="text-[#0F3D2E] underline decoration-[#0F3D2E]/30 underline-offset-4">Rent A Ride</span>, we believe everyone deserves easy access to quality transportation without the stress.
              That&apos;s why we offer a wide selection of vehicles, from compact cars perfect for city cruising to spacious SUVs for family trips.
              Our mission is simple: provide flexible rental options, excellent customer service, and competitive prices that keep you on the road with confidence.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Why Choose Rent A Ride? */}
      <section className="py-12 md:py-20 border-t border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal variant="mask" className="mb-8 md:mb-10">
            <h2 className="showroom-h2 text-[#14171A]">Why Choose Rent A Ride?</h2>
          </ScrollReveal>
          <div className="divide-y divide-[#E5E7EB]">
            {WHY_ABOUT.map((item, i) => (
              <ScrollReveal key={item.num} delay={i * 0.08}>
                <div className="showroom-feature-row py-6 sm:py-8 px-2 sm:px-4 rounded-[16px] grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-6 items-baseline">
                  <span className="sm:col-span-2 showroom-feature-num font-display text-3xl text-[#0F3D2E]/55">
                    {item.num}
                  </span>
                  <h3 className="sm:col-span-4 showroom-h3 text-[#14171A]">{item.title}</h3>
                  <p className="sm:col-span-6 text-base text-[#64748B] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Our Values (3 white cards) */}
      <section className="bg-[#F6F5F2] py-16 md:py-24 border-t border-[#E5E7EB]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-2xl mb-10">
            <ScrollReveal>
              <p className="showroom-kicker mb-2">What Guides Us</p>
            </ScrollReveal>
            <ScrollReveal variant="mask">
              <h2 className="showroom-h2 text-[#14171A]">Our Values</h2>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <p className="mt-3 text-base text-[#64748B] leading-relaxed">
                We&apos;re passionate about making your rental experience seamless and enjoyable.
                Whether you&apos;re traveling for business, planning a weekend getaway, or need a temporary ride,
                Rent A Ride is here to help you get where you need to go — easily and affordably.
              </p>
            </ScrollReveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {VALUES.map((val, i) => (
              <ScrollReveal key={val.num} delay={i * 0.08}>
                <div className="h-full bg-white border border-[#E5E7EB] rounded-[24px] p-7 shadow-[0_6px_18px_rgba(20,23,26,0.04)] flex flex-col justify-between gap-6">
                  <span className="font-display text-3xl text-[#0F3D2E]">{val.num}</span>
                  <div>
                    <h3 className="showroom-h3 text-[#14171A] mb-2">{val.title}</h3>
                    <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
                      {val.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Thank You Emerald Band */}
      <section className="bg-[#0F3D2E] text-white py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <ScrollReveal variant="mask">
            <h2 className="showroom-h2 text-white">
              Thank You for Choosing Rent A Ride
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <p className="mt-3 text-lg text-white/80 mb-8">Let&apos;s hit the road together!</p>
          </ScrollReveal>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <ScrollReveal variant="pop" delay={0.1}>
              <Link
                href="/listing"
                className="group w-full sm:w-auto min-h-[50px] px-7 bg-white hover:bg-[#ECFDF5] text-[#0F3D2E] rounded-full font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                Browse Vehicles
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </ScrollReveal>
            <ScrollReveal variant="pop" delay={0.2}>
              <Link
                href="/auth/register"
                className="w-full sm:w-auto min-h-[50px] px-7 border border-white/60 hover:bg-white/10 text-white rounded-full font-semibold inline-flex items-center justify-center transition-colors"
              >
                Get Started
              </Link>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </div>
  );
}
