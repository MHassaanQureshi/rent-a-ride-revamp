"use client";

import React from "react";
import { signOut } from "next-auth/react";
import { LogOut } from "lucide-react";

export default function Signout({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/" })}
      className={`w-full min-h-[44px] px-4 py-2.5 bg-[#FEE2E2] hover:bg-[#DC2626] text-[#DC2626] hover:text-white rounded-full text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${className}`}
    >
      <LogOut className="w-4 h-4" />
      Sign Out
    </button>
  );
}
