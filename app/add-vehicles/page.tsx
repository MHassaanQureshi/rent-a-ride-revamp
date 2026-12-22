import React from "react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import AddVehicle from "../components/AddVehicle";
import { ArrowRight } from "lucide-react";

export default async function AddVehiclesPage() {
  const session = await getServerSession(authOptions);

  if (session?.user?.role === "provider") {
    return <AddVehicle />;
  }

  return (
    <div className="min-h-[85vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-lg w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
        <p className="poster-kicker text-[#F5C518] mb-3">Provider Access</p>
        <h1 className="poster-h3 text-[#F4F1EA] mb-4 leading-snug">
          You need to register yourself as a provider to list you vehicle
        </h1>
        <div className="road-dash-h text-[#2C323A] my-6" />
        <Link
          href="/auth/register"
          className="min-h-[48px] px-7 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center gap-2 transition-colors"
        >
          Register Yourself
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
