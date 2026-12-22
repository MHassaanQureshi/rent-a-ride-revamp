"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Car,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Plus,
  User as UserIcon,
  X,
} from "lucide-react";
import CurrencySelector from "../CurrencySelector";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function SiteHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  const solidHeader = scrolled || !isHome;

  const mobileLinks = !session
    ? [
        { num: "01", label: "About", href: "/about" },
        { num: "02", label: "Vehicles", href: "/listing" },
        { num: "03", label: "Login", href: "/auth/login" },
        { num: "04", label: "Register", href: "/auth/register" },
      ]
    : [
        { num: "01", label: "About", href: "/about" },
        { num: "02", label: "Vehicles", href: "/listing" },
        { num: "03", label: "My Bookings", href: "/dashboard/user" },
        ...(session.user.role === "provider"
          ? [
              { num: "04", label: "Provider Dashboard", href: "/dashboard/provider" },
              { num: "05", label: "Add Vehicle", href: "/add-vehicles" },
              { num: "06", label: "Profile", href: "/profile" },
            ]
          : [{ num: "04", label: "Profile", href: "/profile" }]),
      ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color] duration-300 ${
          solidHeader
            ? "bg-[#0D0F12]/95 border-b border-[#2C323A] backdrop-blur-sm"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#F4F1EA] group shrink-0"
          >
            <span className="w-9 h-9 rounded-[4px] bg-[#F5C518] text-[#0D0F12] flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Car className="w-5 h-5" />
            </span>
            <span className="font-display text-xl sm:text-2xl tracking-[0.03em] uppercase leading-none">
              Rent A Ride
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            <Link
              href="/about"
              data-active={pathname === "/about"}
              className="nav-dash-link text-sm font-semibold tracking-wide text-[#E6E9EE] hover:text-[#F5C518] transition-colors"
            >
              About
            </Link>
            <Link
              href="/listing"
              data-active={pathname.startsWith("/listing")}
              className="nav-dash-link text-sm font-semibold tracking-wide text-[#E6E9EE] hover:text-[#F5C518] transition-colors"
            >
              Vehicles
            </Link>

            <CurrencySelector variant="header" />

            <span aria-hidden="true" className="w-[1px] h-5 bg-[#2C323A]" />

            {!session ? (
              <div className="flex items-center gap-5">
                <Link
                  href="/auth/login"
                  data-active={pathname === "/auth/login"}
                  className="nav-dash-link text-sm font-semibold tracking-wide text-[#E6E9EE] hover:text-[#F5C518] transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/auth/register"
                  className="min-h-[40px] px-5 py-2 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[4px] text-sm font-bold tracking-wide transition-colors flex items-center"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="min-h-[40px] px-3.5 py-2 rounded-[4px] border border-[#2C323A] hover:border-[#F5C518] bg-[#161A1F] text-[#F4F1EA] text-sm font-medium flex items-center gap-2 transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-[#F5C518]" />
                  <span className="max-w-[160px] truncate">
                    Logged in as <strong className="font-semibold">{session.user.name}</strong>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A7ADB6] transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      role="menu"
                      initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                      transition={{ duration: 0.18, ease: EASE }}
                      className="absolute right-0 mt-2 w-60 bg-[#0D0F12] border border-[#2C323A] rounded-[6px] shadow-2xl overflow-hidden py-1.5"
                    >
                      <div className="px-4 py-2 border-b border-[#2C323A] mb-1">
                        <p className="text-[11px] uppercase tracking-widest text-[#A7ADB6]">
                          {session.user.role}
                        </p>
                        <p className="text-sm font-semibold text-[#F4F1EA] truncate">
                          {session.user.email}
                        </p>
                      </div>

                      <Link
                        href="/dashboard/user"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#E6E9EE] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        My Bookings
                      </Link>

                      {session.user.role === "provider" && (
                        <>
                          <Link
                            href="/dashboard/provider"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#E6E9EE] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            Provider Dashboard
                          </Link>
                          <Link
                            href="/add-vehicles"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#E6E9EE] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            Add Vehicle
                          </Link>
                        </>
                      )}

                      <Link
                        href="/profile"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#E6E9EE] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors"
                      >
                        <UserIcon className="w-4 h-4" />
                        Profile
                      </Link>

                      <div className="my-1 border-t border-dashed border-[#2C323A]" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-[#FFABA0] hover:bg-[#C2412D]/20 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </nav>

          {/* Mobile Menu Toggle (two short road-dash lines) */}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-panel"
            className="md:hidden min-h-[44px] min-w-[44px] px-3 flex items-center gap-2 text-[#F4F1EA] hover:text-[#F5C518] transition-colors"
          >
            <span className="poster-kicker">Menu</span>
            <span aria-hidden="true" className="flex flex-col gap-1.5 w-6">
              <span className="block h-[2px] w-full bg-[#F5C518]" />
              <span className="block h-[2px] w-4 ml-auto bg-[#F4F1EA]" />
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Full-Screen Tarmac Panel */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile menu"
            initial={prefersReduced ? { opacity: 0 } : { y: "-100%" }}
            animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { y: "-100%" }}
            transition={{ duration: 0.32, ease: EASE }}
            className="fixed inset-0 z-[70] bg-[#0D0F12] text-[#F4F1EA] flex flex-col px-6 py-5 overflow-y-auto md:hidden"
          >
            <div className="flex items-center justify-between pb-5 border-b border-[#2C323A]">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5"
              >
                <span className="w-9 h-9 rounded-[4px] bg-[#F5C518] text-[#0D0F12] flex items-center justify-center">
                  <Car className="w-5 h-5" />
                </span>
                <span className="font-display text-2xl uppercase leading-none">
                  Rent A Ride
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#2C323A] rounded-[4px] text-[#F4F1EA] hover:border-[#F5C518] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {session && (
              <div className="py-4 border-b border-dashed border-[#2C323A]">
                <p className="poster-kicker text-[#A7ADB6]">Logged in as</p>
                <p className="text-lg font-bold text-[#F4F1EA] mt-1">{session.user.name}</p>
                <p className="text-xs uppercase tracking-widest text-[#F5C518] mt-0.5">
                  {session.user.role}
                </p>
              </div>
            )}

            <CurrencySelector variant="mobile" className="mt-2" />

            <nav className="flex-1 py-6 flex flex-col divide-y divide-[#2C323A]">
              {mobileLinks.map((item, idx) => (
                <motion.div
                  key={item.href}
                  initial={prefersReduced ? false : { y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    duration: 0.3,
                    delay: prefersReduced ? 0 : 0.1 + idx * 0.06,
                    ease: EASE,
                  }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-baseline gap-4 py-5 group"
                  >
                    <span className="poster-kicker text-[#F5C518]">{item.num}</span>
                    <span className="font-display text-4xl uppercase tracking-wide text-[#F4F1EA] group-hover:text-[#F5C518] transition-colors">
                      {item.label}
                    </span>
                  </Link>
                </motion.div>
              ))}
            </nav>

            {session && (
              <div className="pt-4 border-t border-[#2C323A]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    signOut({ callbackUrl: "/" });
                  }}
                  className="w-full min-h-[48px] bg-[#C2412D] hover:bg-[#A63523] text-[#F4F1EA] rounded-[6px] font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
