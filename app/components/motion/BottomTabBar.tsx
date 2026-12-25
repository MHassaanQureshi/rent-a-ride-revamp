"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion, useReducedMotion } from "motion/react";
import { CalendarCheck, Compass, Home, LayoutDashboard, User } from "lucide-react";

function shouldHideTabBar(pathname: string): boolean {
  if (pathname.startsWith("/auth/")) return true;
  if (pathname.startsWith("/listing/") && pathname !== "/listing") return true;
  if (pathname.startsWith("/bookings/") && pathname !== "/bookings") return true;
  if (pathname.startsWith("/add-vehicles")) return true;
  if (pathname.startsWith("/editvehicle/")) return true;
  return false;
}

export default function BottomTabBar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const prefersReduced = useReducedMotion();

  if (shouldHideTabBar(pathname)) {
    return null;
  }

  const tabs = [
    {
      key: "home",
      label: "Home",
      href: "/",
      icon: Home,
      active: pathname === "/",
    },
    {
      key: "browse",
      label: "Browse",
      href: "/listing",
      icon: Compass,
      active: pathname === "/listing",
    },
    {
      key: "trips",
      label: session ? "Dashboard" : "Trips",
      href: !session ? "/bookings" : session.user?.role === "provider" ? "/dashboard/provider" : "/dashboard/user",
      icon: session ? LayoutDashboard : CalendarCheck,
      active: pathname.startsWith("/dashboard") || pathname === "/bookings",
    },
    {
      key: "profile",
      label: "Profile",
      href: session ? "/profile" : "/auth/login",
      icon: User,
      active: pathname === "/profile",
    },
  ];

  // Dashboards use a full-width bar with labels under the icons.
  if (pathname.startsWith("/dashboard")) {
    return (
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-50 bg-white border-t border-[#DDE5EE] flex pb-[env(safe-area-inset-bottom)]"
      >
        {tabs.map(({ key, label, href, icon: Icon, active }) => (
          <Link
            key={key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex-1 h-[60px] flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${
              active ? "text-[#1D63D8]" : "text-[#526072]"
            }`}
          >
            <Icon className="w-[22px] h-[22px]" />
            {label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed left-4 right-4 z-50 h-[68px] rounded-[34px] frosted-bar border border-[#E5E7EB]/90 shadow-[0_12px_30px_rgba(20,23,26,0.12)] px-2 flex items-center justify-between"
      style={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={`relative flex-1 min-h-[48px] min-w-[44px] rounded-full flex items-center justify-center gap-1.5 px-2.5 text-xs font-semibold transition-colors ${
              tab.active ? "text-white" : "text-[#64748B] hover:text-[#14171A]"
            }`}
          >
            {tab.active && (
              <motion.span
                layoutId={prefersReduced ? undefined : "tab-pill"}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#0F3D2E] shadow-sm"
              />
            )}
            <Icon className="relative z-10 w-[18px] h-[18px] shrink-0" />
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
