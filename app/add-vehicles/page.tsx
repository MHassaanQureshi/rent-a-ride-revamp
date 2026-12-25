import React from "react";
import Link from "next/link";
import { getSessionUser } from "@/lib/authz";
import { PROVIDER_TERMS } from "@/lib/marketplaceConfig";
import AddVehicle from "../components/AddVehicle";
import { ArrowRight } from "lucide-react";
import { connectDataBase } from "@/lib/db";
import User from "@/models/user";

export default async function AddVehiclesPage() {
  const sessionUser = await getSessionUser();
  const session = sessionUser ? { user: sessionUser } : null;

  if (session?.user?.role === "provider") {
    await connectDataBase();
    const provider = await User.findById(session.user.id)
      .select("providerApprovalStatus")
      .lean<{ providerApprovalStatus?: "pending" | "approved" | "rejected" | "unapproved" } | null>();
    const status = provider?.providerApprovalStatus;
    if (!status || status === "approved") {
      return <AddVehicle terms={PROVIDER_TERMS} />;
    }
    return (
      <div className="min-h-[85vh] bg-[#F6F5F2] text-[#14171A] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white border border-[#E5E7EB] rounded-[28px] p-10 text-center">
          <p className="showroom-kicker mb-3">Provider approval</p>
          <h1 className="showroom-h3 mb-4">
            {status === "rejected" ? "Your provider application was rejected" : "Waiting for Super Admin approval"}
          </h1>
          <p className="text-sm text-[#64748B] mb-6">
            {status === "rejected"
              ? "Update your documents and wait for the Super Admin to review your application."
              : "Complete your identity and vehicle documents in Profile. You can list vehicles after approval."}
          </p>
          <Link href="/profile" className="min-h-[48px] px-7 bg-[#0F3D2E] text-white rounded-full font-bold text-sm inline-flex items-center justify-center">
            Go to Profile
          </Link>
        </div>
      </div>
    );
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
