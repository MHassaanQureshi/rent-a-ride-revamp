"use client";

import React, { useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { User as UserIcon } from "lucide-react";
import type { DashboardTab } from "./DashboardShell";
import Signout from "./SignOut";
import ConfirmModal from "./ConfirmModal";
import { useToast } from "./ToastProvider";

export default function DashboardNav({
  tabs,
  tab,
  onTab,
}: {
  tabs: DashboardTab[];
  tab: string;
  onTab: (key: string) => void;
}) {
  const { data: session } = useSession();
  const { success: toastSuccess, error: toastError } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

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
        className="w-full bg-white rounded-[14px] p-3 shadow-[0_1px_3px_rgba(20,40,80,0.10)]"
      >
        <div className="px-3 pt-2 pb-3">
          <p className="font-bold truncate">{session?.user?.name || "Member"}</p>
          <p className="text-xs capitalize text-[#526072]">{session?.user?.role}</p>
        </div>

        <ul className="space-y-1">
          {tabs.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <button
                type="button"
                aria-current={key === tab ? "page" : undefined}
                onClick={() => onTab(key)}
                className={`w-full min-h-[42px] px-3 rounded-[10px] flex items-center gap-3 text-sm font-semibold transition-colors ${
                  key === tab ? "bg-[#E3EEFC] text-[#1D63D8]" : "text-[#3B4757] hover:bg-[#F1F5F9]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            </li>
          ))}
          <li>
            <Link
              href="/profile"
              className="min-h-[42px] px-3 rounded-[10px] flex items-center gap-3 text-sm font-semibold text-[#3B4757] hover:bg-[#F1F5F9]"
            >
              <UserIcon className="w-4 h-4" />
              Profile
            </Link>
          </li>
        </ul>

        <div className="mt-3 pt-3 border-t border-[#E8EDF3] space-y-2">
          <Signout />
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="w-full min-h-[40px] text-xs font-semibold text-[#526072] hover:text-[#B91C1C]"
          >
            Delete account
          </button>
        </div>
      </nav>

      <ConfirmModal
        open={confirmOpen}
        title="Delete your account?"
        description="This permanently removes your account and any vehicles you listed. It cannot be undone. You need to finish open bookings first."
        confirmLabel="Delete Account"
        danger
        loading={deleting}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
