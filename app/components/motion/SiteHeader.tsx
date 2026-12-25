"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Car,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  User as UserIcon,
  Bell,
} from "lucide-react";
import CurrencySelector from "../CurrencySelector";
import BottomSheet from "./BottomSheet";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function SiteHeader() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ _id: string; title: string; body: string; link: string; read: boolean }>>([]);

  const isHome = pathname === "/";
  const isDetailImmersive = pathname.startsWith("/listing/") && pathname !== "/listing";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!session) return;
    fetch("/api/notifications")
      .then((response) => response.ok ? response.json() : [])
      .then((data) => setNotifications(Array.isArray(data) ? data : []))
      .catch(() => setNotifications([]));
  }, [session]);

  return (
    <>
      {/* Desktop Sticky Header */}
      <header
        className={`hidden md:block fixed top-0 left-0 right-0 z-50 h-[72px] transition-[background-color,border-color,box-shadow] duration-250 ${
          scrolled
            ? "frosted-bar border-b border-[#E5E7EB] shadow-[0_4px_16px_rgba(20,23,26,0.04)]"
            : "bg-white border-b border-transparent"
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-full flex items-center justify-between gap-6">
          {/* Left: Emerald Car Mark + Fraunces Wordmark */}
          <Link href="/" className="flex items-center gap-2.5 text-[#14171A] group shrink-0">
            <span className="w-9 h-9 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
              <Car className="w-4 h-4" />
            </span>
            <span className="font-display text-2xl tracking-[-0.015em] leading-none">
              Rent A Ride
            </span>
          </Link>

          {/* Centre: Home, About, Vehicles */}
          <nav aria-label="Primary navigation" className="flex items-center gap-8">
            <Link
              href="/"
              data-active={pathname === "/"}
              className="nav-emerald-link text-sm font-semibold text-[#14171A] hover:text-[#0F3D2E] transition-colors"
            >
              Home
            </Link>
            <Link
              href="/about"
              data-active={pathname === "/about"}
              className="nav-emerald-link text-sm font-semibold text-[#14171A] hover:text-[#0F3D2E] transition-colors"
            >
              About
            </Link>
            <Link
              href="/listing"
              data-active={pathname.startsWith("/listing")}
              className="nav-emerald-link text-sm font-semibold text-[#14171A] hover:text-[#0F3D2E] transition-colors"
            >
              Vehicles
            </Link>
          </nav>

          {/* Right: Currency + Auth */}
          <div className="flex items-center gap-3 shrink-0">
            <CurrencySelector variant="header" />
            {session && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen((value) => !value)}
                  aria-label="Notifications"
                  className="relative h-10 w-10 rounded-full border border-[#E5E7EB] bg-white flex items-center justify-center"
                >
                  <Bell className="h-4 w-4 text-[#0F3D2E]" />
                  {notifications.some((item) => !item.read) && (
                    <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F97316]" />
                  )}
                </button>
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-[320px] max-h-[420px] overflow-y-auto rounded-[20px] border border-[#E5E7EB] bg-white p-2 shadow-[0_12px_30px_rgba(20,23,26,.12)]">
                    {notifications.length === 0 ? (
                      <p className="px-3 py-4 text-sm text-[#64748B]">No updates yet.</p>
                    ) : notifications.map((item) => (
                      <Link
                        key={item._id}
                        href={item.link || "/"}
                        onClick={() => {
                          setNotificationsOpen(false);
                          fetch("/api/notifications/read", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: item._id }),
                          }).catch(() => undefined);
                        }}
                        className={`block rounded-[14px] px-3 py-3 ${item.read ? "bg-white" : "bg-[#ECFDF5]"}`}
                      >
                        <p className="text-sm font-bold text-[#14171A]">{item.title}</p>
                        {item.body && <p className="mt-1 text-xs text-[#64748B]">{item.body}</p>}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!session ? (
              <div className="flex items-center gap-3 ml-1">
                <Link
                  href="/auth/login"
                  className="min-h-[40px] px-3 flex items-center text-sm font-semibold text-[#14171A] hover:text-[#0F3D2E] transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/auth/register"
                  className="min-h-[40px] px-5 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold flex items-center transition-colors"
                >
                  Register
                </Link>
              </div>
            ) : (
              <div ref={accountRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="min-h-[40px] px-4 rounded-full border border-[#E5E7EB] hover:border-[#0F3D2E] bg-white text-[#14171A] text-sm font-semibold flex items-center gap-2 transition-colors"
                >
                  <span className="w-6 h-6 rounded-full bg-[#ECFDF5] text-[#0F3D2E] flex items-center justify-center">
                    <UserIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="hidden lg:block max-w-[160px] truncate">
                    Logged in as {session.user.name}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#64748B] transition-transform duration-200 ${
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
                      className="absolute right-0 mt-2 w-60 bg-white border border-[#E5E7EB] rounded-[20px] shadow-[0_12px_30px_rgba(20,23,26,0.12)] overflow-hidden py-2"
                    >
                      <div className="px-4 py-2.5 border-b border-[#E5E7EB] mb-1">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
                          {session.user.role}
                        </p>
                        <p className="text-sm font-semibold text-[#14171A] truncate">
                          {session.user.email}
                        </p>
                      </div>

                      <Link
                        href="/dashboard/user"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F6F5F2] hover:text-[#0F3D2E] transition-colors"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#64748B]" />
                        My Bookings
                      </Link>

                      {session.user.role === "provider" && (
                        <>
                          <Link
                            href="/dashboard/provider"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F6F5F2] hover:text-[#0F3D2E] transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4 text-[#64748B]" />
                            Provider Dashboard
                          </Link>
                          <Link
                            href="/add-vehicles"
                            role="menuitem"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F6F5F2] hover:text-[#0F3D2E] transition-colors"
                          >
                            <Plus className="w-4 h-4 text-[#64748B]" />
                            Add Vehicle
                          </Link>
                        </>
                      )}

                      <Link
                        href="/profile"
                        role="menuitem"
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#14171A] hover:bg-[#F6F5F2] hover:text-[#0F3D2E] transition-colors"
                      >
                        <UserIcon className="w-4 h-4 text-[#64748B]" />
                        Profile
                      </Link>

                      <div className="my-1 border-t border-[#E5E7EB]" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => signOut({ callbackUrl: "/" })}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#DC2626] hover:bg-[#FEE2E2]/50 transition-colors text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Compact Top Bar (hidden on immersive vehicle details which has floating overlay buttons) */}
      {!isDetailImmersive && (
        <header
          className={`md:hidden fixed top-0 left-0 right-0 z-50 h-14 px-4 flex items-center justify-between transition-[background-color,border-color] duration-200 ${
            scrolled
              ? "frosted-bar border-b border-[#E5E7EB]"
              : "bg-white border-b border-transparent"
          }`}
        >
          {isHome ? (
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="w-11 h-11 rounded-full bg-[#F6F5F2] text-[#14171A] flex items-center justify-center active:scale-95 transition-transform"
            >
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="w-11 h-11 rounded-full bg-[#F6F5F2] text-[#14171A] flex items-center justify-center active:scale-95 transition-transform"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          <Link href="/" className="font-display text-xl text-[#14171A] tracking-[-0.015em]">
            Rent A Ride
          </Link>

          <Link
            href={session ? "/profile" : "/auth/login"}
            aria-label={session ? "Profile" : "Login"}
            className="w-11 h-11 rounded-full bg-[#F6F5F2] text-[#14171A] flex items-center justify-center active:scale-95 transition-transform"
          >
            <UserIcon className="w-5 h-5" />
          </Link>
        </header>
      )}

      {/* Mobile Menu Bottom Sheet */}
      <BottomSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        kicker="Menu"
        title="Rent A Ride"
      >
        <div className="space-y-2">
          {session && (
            <div className="bg-[#F6F5F2] rounded-[16px] p-4 mb-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#64748B]">
                Logged in as
              </p>
              <p className="text-base font-bold text-[#14171A] mt-0.5">{session.user.name}</p>
              <p className="text-xs font-semibold text-[#0F3D2E] capitalize">{session.user.role}</p>
            </div>
          )}

          <CurrencySelector variant="mobile" />

          <div className="divide-y divide-[#E5E7EB]">
            <Link
              href="/about"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between py-4 text-base font-semibold text-[#14171A]"
            >
              About
            </Link>
            <Link
              href="/listing"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between py-4 text-base font-semibold text-[#14171A]"
            >
              Vehicles
            </Link>
            <Link
              href="/contact"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between py-4 text-base font-semibold text-[#14171A]"
            >
              Contact / Help
            </Link>
            {session?.user?.role === "provider" && (
              <>
                <Link
                  href="/dashboard/provider"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-4 text-base font-semibold text-[#0F3D2E]"
                >
                  Provider Dashboard
                </Link>
                <Link
                  href="/add-vehicles"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-4 text-base font-semibold text-[#0F3D2E]"
                >
                  Add Vehicle
                </Link>
              </>
            )}
          </div>

          <div className="pt-4 space-y-2.5">
            {!session ? (
              <>
                <Link
                  href="/auth/register"
                  onClick={() => setMenuOpen(false)}
                  className="w-full min-h-[48px] bg-[#0F3D2E] text-white rounded-[16px] font-semibold text-sm flex items-center justify-center"
                >
                  Register
                </Link>
                <Link
                  href="/auth/login"
                  onClick={() => setMenuOpen(false)}
                  className="w-full min-h-[48px] border border-[#0F3D2E] text-[#0F3D2E] rounded-[16px] font-semibold text-sm flex items-center justify-center"
                >
                  Login
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                className="w-full min-h-[48px] bg-[#FEE2E2] text-[#DC2626] rounded-[16px] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
