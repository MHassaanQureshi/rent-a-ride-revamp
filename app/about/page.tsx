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
    offset: "md:mt-0",
  },
  {
    num: "02",
    title: "Community",
    description:
      "Building lasting relationships with our customers and partners.",
    offset: "md:mt-12",
  },
  {
    num: "03",
    title: "Excellence",
    description:
      "Committed to providing the highest quality service every time.",
    offset: "md:mt-4",
  },
] as const;

export default function About() {
  return (
    <div className="w-full overflow-x-clip">
      {/* Dark Poster Top Band */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 md:pt-36 pb-20 md:pb-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <ScrollReveal>
            <p className="poster-kicker text-[#F5C518] mb-5">About</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="poster-h1 text-[#F4F1EA] leading-[0.94]">
              Welcome to
              <span className="block text-[#F5C518] mt-1">Rent A Ride</span>
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.1}>
            <div className="mx-auto my-6 h-[3px] w-14 bg-[#F5C518]" />
            <p className="text-base sm:text-lg text-[#D4D8DF] max-w-2xl mx-auto leading-relaxed">
              Your trusted partner for hassle-free, affordable, and convenient vehicle rentals.
              Whether you need a reliable ride for a day, a week, or longer, we&apos;re here to get you moving smoothly and safely.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Our Mission (Paper, pull quote off-centre) */}
      <section className="bg-[#F4F1EA] text-[#111418] py-20 md:py-28">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-20 border-b border-[#D8D2C4]">
            <div className="lg:col-span-4">
              <ScrollReveal>
                <p className="poster-kicker text-[#5B616B]">01 / Our Mission</p>
                <h2 className="poster-h2 text-[#111418] mt-3">Our Mission</h2>
              </ScrollReveal>
            </div>
            <div className="lg:col-span-8">
              <ScrollReveal delay={0.08}>
                <p className="text-xl sm:text-2xl md:text-[1.7rem] leading-[1.55] font-medium text-[#111418]">
                  At{" "}
                  <span className="font-bold underline decoration-[#F5C518] decoration-4 underline-offset-4">
                    Rent A Ride
                  </span>
                  , we believe everyone deserves easy access to quality transportation without the stress.
                  That&apos;s why we offer a wide selection of vehicles, from compact cars perfect for city cruising to spacious SUVs for family trips.
                  Our mission is simple: provide flexible rental options, excellent customer service, and competitive prices that keep you on the road with confidence.
                </p>
              </ScrollReveal>
            </div>
          </div>

          {/* Why Choose Rent A Ride? (sticky left heading, numbered rows right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-20">
            <div className="lg:col-span-4 lg:sticky lg:top-28 lg:self-start">
              <ScrollReveal>
                <p className="poster-kicker text-[#5B616B] mb-3">02 / Why Us</p>
                <h2 className="poster-h2 text-[#111418]">
                  Why Choose Rent A Ride?
                </h2>
              </ScrollReveal>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#D8D2C4]">
              {WHY_ABOUT.map((item, i) => (
                <ScrollReveal key={item.num} delay={i * 0.08}>
                  <div className="poster-feature-row py-7 sm:py-9 px-2 sm:px-4 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline">
                    <span className="sm:col-span-2 poster-feature-num font-display text-4xl sm:text-5xl text-[#2A2F36]/40 leading-none">
                      {item.num}
                    </span>
                    <h3 className="sm:col-span-4 poster-h3 text-[#111418]">
                      {item.title}
                    </h3>
                    <p className="sm:col-span-6 text-base text-[#5B616B] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Our Values (Tarmac, 3 staggered panels separated by dashed road lines) */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] py-20 md:py-28">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="max-w-3xl mb-14 md:mb-16">
            <ScrollReveal>
              <p className="poster-kicker text-[#F5C518] mb-3">03 / Values</p>
            </ScrollReveal>
            <ScrollReveal variant="mask">
              <h2 className="poster-h2 text-[#F4F1EA]">Our Values</h2>
            </ScrollReveal>
            <ScrollReveal delay={0.08}>
              <p className="mt-4 text-base sm:text-lg text-[#A7ADB6] leading-relaxed">
                We&apos;re passionate about making your rental experience seamless and enjoyable.
                Whether you&apos;re traveling for business, planning a weekend getaway, or need a temporary ride,
                Rent A Ride is here to help you get where you need to go — easily and affordably.
              </p>
            </ScrollReveal>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 items-start">
            {VALUES.map((val, i) => (
              <ScrollReveal key={val.num} delay={i * 0.1} className={val.offset}>
                <div
                  className={`p-7 sm:p-9 bg-[#161A1F] border border-[#2C323A] rounded-[6px] md:rounded-none ${
                    i > 0 ? "md:border-l md:border-l-dashed md:border-l-[#F5C518]/50" : ""
                  } ${i === 0 ? "md:rounded-l-[6px]" : ""} ${
                    i === VALUES.length - 1 ? "md:rounded-r-[6px]" : ""
                  } min-h-[210px] flex flex-col justify-between`}
                >
                  <p className="font-display text-4xl text-[#F5C518] leading-none">
                    {val.num}
                  </p>
                  <div className="mt-8">
                    <h3 className="poster-h3 text-[#F4F1EA] mb-2">{val.title}</h3>
                    <p className="text-base text-[#A7ADB6] leading-relaxed">
                      {val.description}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Thank You Band (Lane Yellow) */}
      <section className="bg-[#F5C518] text-[#0D0F12] py-20 md:py-28">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 text-center">
          <ScrollReveal variant="mask">
            <h2 className="poster-h1 text-[#0D0F12]">
              Thank You for Choosing Rent A Ride
            </h2>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <p className="mt-4 text-lg sm:text-xl font-medium text-[#0D0F12]/80 mb-9">
              Let&apos;s hit the road together!
            </p>
          </ScrollReveal>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <ScrollReveal variant="pop" delay={0.1}>
              <Link
                href="/listing"
                className="group w-full sm:w-auto min-h-[50px] px-7 py-3 bg-[#0D0F12] hover:bg-[#1E232B] text-[#F4F1EA] rounded-[6px] font-bold text-base transition-colors inline-flex items-center justify-center gap-2"
              >
                Browse Vehicles
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </ScrollReveal>
            <ScrollReveal variant="pop" delay={0.2}>
              <Link
                href="/auth/register"
                className="w-full sm:w-auto min-h-[50px] px-7 py-3 bg-transparent hover:bg-[#0D0F12]/10 text-[#0D0F12] border-2 border-[#0D0F12] rounded-[6px] font-bold text-base transition-colors inline-flex items-center justify-center"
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
