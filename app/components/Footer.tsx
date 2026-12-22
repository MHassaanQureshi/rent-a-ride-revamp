import React from "react";
import Link from "next/link";
import ScrollReveal from "./motion/ScrollReveal";
import CurrencySelector from "./CurrencySelector";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#0D0F12] text-[#F4F1EA] pt-20 md:pt-28 pb-10 border-t border-[#2C323A] scroll-mt-24">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        {/* Big Wordmark */}
        <ScrollReveal variant="mask" className="mb-12 md:mb-16">
          <div className="font-display uppercase leading-[0.88] text-[clamp(3.25rem,11vw,9.5rem)] tracking-[0.01em] text-[#F4F1EA] select-none">
            Rent A <span className="text-[#F5C518]">Ride</span>
          </div>
        </ScrollReveal>

        <div className="road-dash-h text-[#2C323A] mb-12" />

        {/* Three Clean Columns (NO "Contact details: not on the live site" text!) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 pb-14">
          <div>
            <p className="poster-kicker text-[#F5C518] mb-5">01 / Explore</p>
            <ul className="space-y-3 text-base text-[#D4D8DF]">
              <li>
                <Link href="/" className="hover:text-[#F5C518] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#F5C518] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/listing" className="hover:text-[#F5C518] transition-colors">
                  Vehicles
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="poster-kicker text-[#F5C518] mb-5">02 / Account</p>
            <ul className="space-y-3 text-base text-[#D4D8DF]">
              <li>
                <Link href="/auth/login" className="hover:text-[#F5C518] transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-[#F5C518] transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-[#F5C518] transition-colors">
                  Become a Provider
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="poster-kicker text-[#F5C518] mb-5">03 / Help</p>
            <ul className="space-y-3 text-base text-[#D4D8DF]">
              <li>
                <Link href="/contact" className="hover:text-[#F5C518] transition-colors">
                  Contact / Help
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#F5C518] transition-colors">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#F5C518] transition-colors">
                  Privacy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Line */}
        <div className="ticket-divider-dark pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-[#A7ADB6]">
          <div className="flex flex-wrap items-center gap-4">
            <p>© Rent A Ride {year}</p>
            <p className="poster-kicker text-[#A7ADB6]">Cars · Bikes · Pickups</p>
          </div>
          <CurrencySelector variant="footer" />
        </div>
      </div>
    </footer>
  );
}
