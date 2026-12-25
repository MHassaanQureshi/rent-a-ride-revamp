import React from "react";
import Link from "next/link";
import ScrollReveal from "./motion/ScrollReveal";
import CurrencySelector from "./CurrencySelector";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#F6F5F2] text-[#14171A] pt-16 md:pt-20 pb-[calc(108px+env(safe-area-inset-bottom))] md:pb-12 border-t border-[#E5E7EB]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <ScrollReveal variant="mask" className="mb-10">
          <div className="font-display text-[clamp(2.25rem,6vw,4.25rem)] text-[#0F3D2E] leading-none tracking-[-0.02em]">
            Rent A Ride
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 pb-12 border-b border-[#E5E7EB]">
          <div>
            <p className="showroom-kicker mb-4">Explore</p>
            <ul className="space-y-3 text-sm font-medium text-[#14171A]">
              <li>
                <Link href="/" className="hover:text-[#0F3D2E] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#0F3D2E] transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link href="/listing" className="hover:text-[#0F3D2E] transition-colors">
                  Vehicles
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="showroom-kicker mb-4">Account</p>
            <ul className="space-y-3 text-sm font-medium text-[#14171A]">
              <li>
                <Link href="/auth/login" className="hover:text-[#0F3D2E] transition-colors">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-[#0F3D2E] transition-colors">
                  Register
                </Link>
              </li>
              <li>
                <Link href="/auth/register" className="hover:text-[#0F3D2E] transition-colors">
                  Become a Provider
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="showroom-kicker mb-4">Help</p>
            <ul className="space-y-3 text-sm font-medium text-[#14171A]">
              <li>
                <Link href="/contact" className="hover:text-[#0F3D2E] transition-colors">
                  Contact / Help
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#0F3D2E] transition-colors">
                  Terms
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#0F3D2E] transition-colors">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/#quick-guides" className="hover:text-[#0F3D2E] transition-colors">
                  Quick Guides
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-[#64748B]">
          <div className="flex flex-wrap items-center gap-4">
            <p>© Rent A Ride {year}</p>
            <p className="showroom-kicker text-[11px]">Cars · Bikes · Pickups</p>
          </div>
          <CurrencySelector variant="footer" />
        </div>
      </div>
    </footer>
  );
}
