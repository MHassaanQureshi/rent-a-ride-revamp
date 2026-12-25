"use client";

import React, { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronRight, type LucideIcon } from "lucide-react";
import DashboardNav from "./DashboardNav";

export interface DashboardTab {
  key: string;
  label: string;
  icon: LucideIcon;
}

// Section links used before the dashboard had tabs, still present in old bookmarks.
const OLD_SECTIONS: Record<string, string> = {
  "#receive": "requests",
  "#bookings": "trips",
  "#vehicle": "vehicles",
};

/** The open tab lives in the address (?tab=...), so Back, refresh and links all work. */
export function useDashboardTab(tabs: DashboardTab[]) {
  const requested = useSearchParams().get("tab") || "";
  const tab = tabs.some((item) => item.key === requested) ? requested : tabs[0].key;

  const openTab = (key: string) => {
    const path = window.location.pathname;
    window.history.pushState(null, "", key === tabs[0].key ? path : `${path}?tab=${key}`);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    const followOldLink = () => {
      const target = OLD_SECTIONS[window.location.hash];
      if (target && tabs.some((item) => item.key === target)) {
        window.history.replaceState(null, "", `${window.location.pathname}?tab=${target}`);
      }
    };
    followOldLink();
    window.addEventListener("hashchange", followOldLink);
    return () => window.removeEventListener("hashchange", followOldLink);
  }, [tabs]);

  return { tab, openTab };
}

/**
 * Dashboard frame. Phones and tablets get scrolling tabs under the title;
 * desktops get the same sections in a sidebar.
 */
export default function DashboardShell({
  title,
  subtitle,
  action,
  tabs,
  tab,
  onTab,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  tabs: DashboardTab[];
  tab: string;
  onTab: (key: string) => void;
  children: React.ReactNode;
}) {
  const strip = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const row = strip.current;
    const selected = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && selected) {
      row.scrollTo({ left: selected.offsetLeft - (row.clientWidth - selected.offsetWidth) / 2 });
    }
  }, [tab]);

  return (
    <div className="w-full min-h-screen bg-[linear-gradient(180deg,#E3EEFC_0,#F1F5F9_340px)] text-[#14171A] pt-14 md:pt-[72px] pb-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-3 pt-4 pb-2 lg:pt-8 lg:pb-6">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight truncate">{title}</h1>
            {subtitle && <p className="text-sm text-[#526072] truncate">{subtitle}</p>}
          </div>
          {action}
        </div>
      </div>

      <nav
        aria-label="Dashboard sections"
        className="lg:hidden sticky top-14 md:top-[72px] z-30 bg-[#EAF2FC]/95 backdrop-blur border-b border-[#D5DFEC]"
      >
        <div
          ref={strip}
          className="relative max-w-[1440px] mx-auto px-2 sm:px-4 flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((item) => {
            const active = item.key === tab;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onTab(item.key)}
                className={`shrink-0 min-h-[46px] px-3.5 text-[15px] font-semibold border-b-[3px] transition-colors ${
                  active ? "border-[#1D63D8] text-[#1D63D8]" : "border-transparent text-[#526072]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-4 lg:pt-0 lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8 lg:items-start">
        <aside className="hidden lg:block lg:sticky lg:top-[96px]">
          <DashboardNav tabs={tabs} tab={tab} onTab={onTab} />
        </aside>
        <div className="min-w-0 space-y-4 lg:space-y-6">{children}</div>
      </div>
    </div>
  );
}

const TONES = {
  green: { chip: "bg-[#CFF5E1] text-[#0B7A4B]", text: "text-[#0B7A4B]" },
  blue: { chip: "bg-[#D6E6FD] text-[#1D63D8]", text: "text-[#1D63D8]" },
  purple: { chip: "bg-[#EBDDFB] text-[#7C3AAE]", text: "text-[#7C3AAE]" },
  gray: { chip: "bg-[#E8ECF1] text-[#526072]", text: "text-[#526072]" },
  red: { chip: "bg-[#FEE2E2] text-[#B91C1C]", text: "text-[#B91C1C]" },
};

export interface StatCard {
  value: number;
  label: string;
  note: string;
  tone: keyof typeof TONES;
  icon: LucideIcon;
  onClick: () => void;
}

export function StatCards({ cards }: { cards: StatCard[] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
      {cards.map(({ value, label, note, tone, icon: Icon, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className="text-left bg-white rounded-[14px] p-3.5 sm:p-4 lg:p-5 shadow-[0_1px_3px_rgba(20,40,80,0.10)] hover:shadow-[0_4px_14px_rgba(20,40,80,0.12)] transition-shadow"
        >
          <span className={`w-8 h-8 lg:w-9 lg:h-9 rounded-[9px] flex items-center justify-center ${TONES[tone].chip}`}>
            <Icon className="w-[18px] h-[18px]" />
          </span>
          <span className={`block mt-3 text-lg lg:text-2xl font-bold leading-tight ${TONES[tone].text}`}>
            {value} {label}
          </span>
          <span className="block mt-0.5 text-xs lg:text-sm text-[#526072]">{note}</span>
        </button>
      ))}
    </div>
  );
}

export function DashboardCard({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-[14px] p-4 sm:p-5 lg:p-6 shadow-[0_1px_3px_rgba(20,40,80,0.10)]">
      <h2 className="text-base lg:text-lg font-bold">{title}</h2>
      {note && <p className="text-xs lg:text-sm text-[#526072]">{note}</p>}
      {children}
    </section>
  );
}

export interface StatusSlice {
  label: string;
  value: number;
  color: string;
  onClick: () => void;
}

/** Ring chart plus one tappable row per status. The rows carry the numbers for screen readers. */
export function StatusOverview({ slices, unit }: { slices: StatusSlice[]; unit: string }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = 70;
  const around = 2 * Math.PI * radius;
  let used = 0;

  return (
    <DashboardCard title="Status overview" note="Open and completed bookings">
      <div className="relative w-[190px] h-[190px] lg:w-[220px] lg:h-[220px] mx-auto my-4">
        <svg viewBox="0 0 190 190" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="95" cy="95" r={radius} fill="none" stroke="#EDF1F6" strokeWidth="32" />
          {slices.map((slice) => {
            if (!slice.value) return null;
            const length = (slice.value / total) * around;
            const offset = -used;
            used += length;
            return (
              <circle
                key={slice.label}
                cx="95"
                cy="95"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth="32"
                strokeDasharray={`${length} ${around - length}`}
                strokeDashoffset={offset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold leading-none">{total}</span>
          <span className="mt-1 text-xs text-[#526072]">{unit}</span>
        </div>
      </div>
      <ul className="divide-y divide-[#E8EDF3]">
        {slices.map((slice) => (
          <li key={slice.label}>
            <button
              type="button"
              onClick={slice.onClick}
              className="w-full min-h-[48px] flex items-center gap-3 text-[15px] font-medium text-left hover:bg-[#F6F9FC]"
            >
              <span className="w-4 h-4 rounded-[4px] shrink-0" style={{ background: slice.color }} />
              <span className="flex-1">{slice.label}</span>
              <span className="font-semibold">{slice.value}</span>
              <ChevronRight className="w-4 h-4 text-[#7A8798]" />
            </button>
          </li>
        ))}
      </ul>
    </DashboardCard>
  );
}

export function SummarySkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 lg:gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-[112px] bg-white rounded-[14px] animate-pulse" />
        ))}
      </div>
      <div className="h-[340px] bg-white rounded-[14px] animate-pulse" />
    </div>
  );
}
