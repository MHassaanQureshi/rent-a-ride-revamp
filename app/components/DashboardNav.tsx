"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  CalendarCheck,
  Car,
  ClipboardList,
  Plus,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import Signout from "./SignOut";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./ToastProvider";

export default function DashboardNav() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { success: toastSuccess, error: toastError } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isProvider = session?.user?.role === "provider";

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/user", { method: "DELETE" });
      if (res.ok) {
        toastSuccess("Account deleted.");
        signOut({ callbackUrl: "/" });
      } else {
        const data = await res.json().catch(() => null);
        toastError(data?.error?.message || "Unable to delete your Account.");
      }
    } catch {
      toastError("Failed to delete Account.");
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <nav
        aria-label="Dashboard navigation"
        className="w-full bg-[#0D0F12] text-[#F4F1EA] border border-[#2C323A] rounded-[6px] p-5 flex flex-col gap-6"
      >
        <div className="pb-4 border-b border-dashed border-[#2C323A]">
          <p className="poster-kicker text-[#F5C518]">Account</p>
          <p className="text-lg font-bold text-[#F4F1EA] mt-1 truncate">
            {session?.user?.name || "Member"}
          </p>
          <p className="text-xs uppercase tracking-widest text-[#A7ADB6] mt-0.5">
            {session?.user?.role}
          </p>
        </div>

        <ul className="flex md:flex-col gap-1.5 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
          {isProvider && (
            <li className="shrink-0">
              <Link
                href="/dashboard/provider#receive"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] text-sm font-semibold text-[#D4D8DF] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors whitespace-nowrap"
              >
                <ClipboardList className="w-4 h-4 text-[#F5C518]" />
                Bookings Received
              </Link>
            </li>
          )}

          <li className="shrink-0">
            <Link
              href={isProvider ? "/dashboard/provider#bookings" : "/dashboard/user"}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname === "/dashboard/user"
                  ? "bg-[#F5C518] text-[#0D0F12]"
                  : "text-[#D4D8DF] hover:bg-[#161A1F] hover:text-[#F5C518]"
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              Your Bookings
            </Link>
          </li>

          {isProvider && (
            <>
              <li className="shrink-0">
                <Link
                  href="/dashboard/provider#vehicle"
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] text-sm font-semibold text-[#D4D8DF] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors whitespace-nowrap"
                >
                  <Car className="w-4 h-4 text-[#F5C518]" />
                  Your Vehicles
                </Link>
              </li>
              <li className="shrink-0">
                <Link
                  href="/add-vehicles"
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] text-sm font-semibold text-[#D4D8DF] hover:bg-[#161A1F] hover:text-[#F5C518] transition-colors whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 text-[#F5C518]" />
                  Add Vehicle
                </Link>
              </li>
            </>
          )}

          <li className="shrink-0">
            <Link
              href="/profile"
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-[4px] text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname === "/profile"
                  ? "bg-[#F5C518] text-[#0D0F12]"
                  : "text-[#D4D8DF] hover:bg-[#161A1F] hover:text-[#F5C518]"
              }`}
            >
              <UserIcon className="w-4 h-4" />
              Profile
            </Link>
          </li>
        </ul>

        <div className="hidden md:flex flex-col gap-2.5 pt-4 border-t border-dashed border-[#2C323A]">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[42px] px-4 rounded-[6px] border border-[#C2412D]/60 text-[#FFABA0] hover:bg-[#C2412D]/20 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </button>
          <Signout />
        </div>
      </nav>

      <ConfirmModal
        open={confirmOpen}
        title="Delete your account?"
        description="This permanently removes your account, and if you are a provider, your listed vehicles and related bookings. This cannot be undone."
        confirmLabel="Delete Account"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
