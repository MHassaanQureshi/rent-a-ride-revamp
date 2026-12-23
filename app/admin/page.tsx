"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import BottomSheet from "@/app/components/motion/BottomSheet";
import { Check, ExternalLink, X } from "lucide-react";
import Link from "next/link";

type Tab = "providers" | "verification" | "disputes" | "bookings" | "users";

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("providers");
  const [loading, setLoading] = useState(true);
  const [verification, setVerification] = useState<{ users: any[]; vehicles: any[] }>({ users: [], vehicles: [] });
  const [disputes, setDisputes] = useState<any[]>([]);
  const [bookingData, setBookingData] = useState<{ summary: any; bookings: any[] }>({ summary: {}, bookings: [] });
  const [users, setUsers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [providers, setProviders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [decisionTarget, setDecisionTarget] = useState<any | null>(null);
  const [decision, setDecision] = useState<"no_deduction" | "deduct" | "full_deposit">("no_deduction");
  const [deduction, setDeduction] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (session?.user?.role === "superadmin") setTab("providers");
  }, [session?.user?.role]);

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/auth/login?callbackUrl=/admin");
  }, [status, router]);

  const loadTab = async (nextTab = tab) => {
    setLoading(true);
    try {
      if (nextTab === "providers") {
        const response = await fetch("/api/admin/providers");
        if (response.ok) setProviders(await response.json());
      } else if (nextTab === "verification") {
        const response = await fetch("/api/admin/verifications");
        if (response.ok) setVerification(await response.json());
      } else if (nextTab === "disputes") {
        const response = await fetch("/api/admin/disputes");
        if (response.ok) setDisputes(await response.json());
      } else if (nextTab === "bookings") {
        const response = await fetch(`/api/admin/bookings${search ? `?search=${encodeURIComponent(search)}` : ""}`);
        if (response.ok) setBookingData(await response.json());
      } else {
        const [usersResponse, vehiclesResponse] = await Promise.all([
          fetch(`/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ""}`),
          fetch(`/api/admin/vehicles${search ? `?search=${encodeURIComponent(search)}` : ""}`),
        ]);
        if (usersResponse.ok) setUsers(await usersResponse.json());
        if (vehiclesResponse.ok) setVehicles(await vehiclesResponse.json());
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") loadTab(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, status]);

  const reviewVerification = async (type: "user" | "vehicle", id: string, action: "approve" | "reject", note = "") => {
    await fetch(`/api/admin/verifications/${type}/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    await loadTab("verification");
  };

  const reviewProvider = async (id: string, action: "approve" | "reject", note = "") => {
    await fetch(`/api/admin/providers/${id}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, note }),
    });
    await loadTab("providers");
  };

  const submitDispute = async () => {
    if (!decisionTarget) return;
    await fetch(`/api/admin/disputes/${decisionTarget._id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        decision,
        amount: Number(deduction || 0),
        reason,
      }),
    });
    setDecisionTarget(null);
    setDeduction("");
    setReason("");
    await loadTab("disputes");
  };

  const releasePayout = async (id: string) => {
    await fetch(`/api/admin/payouts/${id}/release`, { method: "POST" });
    await loadTab("bookings");
  };

  const toggleUser = async (id: string, suspended: boolean) => {
    await fetch(`/api/admin/users/${id}/suspend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ suspended, reason: suspended ? "Suspended by admin." : "" }),
    });
    await loadTab("users");
  };

  const toggleFeature = async (id: string, featured: boolean) => {
    await fetch(`/api/admin/vehicles/${id}/feature`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured }),
    });
    await loadTab("users");
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-16">
      <div className="py-8 md:py-10">
        <p className="showroom-kicker mb-2">Founder access</p>
        <h1 className="showroom-h1 text-[#14171A]">Admin Dashboard</h1>
      </div>

      <div className="md:grid md:grid-cols-12 gap-6 items-start">
        <aside className="md:col-span-3 mb-4 md:mb-0">
          <nav className="flex md:flex-col gap-2 overflow-x-auto no-scrollbar md:overflow-visible rounded-[20px] border border-[#E5E7EB] bg-white p-2">
            {([
              ["providers", "Provider Approvals"],
              ["verification", "Verification Queue"],
              ["disputes", "Damage & Disputes"],
              ["bookings", "Bookings & Payouts"],
              ["users", "Users & Vehicles"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`min-h-[44px] shrink-0 rounded-[14px] px-4 text-left text-sm font-bold ${
                  tab === key ? "bg-[#0F3D2E] text-white" : "text-[#64748B] hover:bg-[#F6F5F2]"
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="md:col-span-9 space-y-4">
          {(tab === "bookings" || tab === "users") && (
            <div className="flex gap-2 rounded-[20px] border border-[#E5E7EB] bg-white p-3">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && loadTab(tab)}
                placeholder="Search"
                className="h-[52px] min-w-0 flex-1 rounded-[14px] border border-[#E5E7EB] px-4 text-sm"
              />
              <button type="button" onClick={() => loadTab(tab)} className="min-h-[52px] rounded-full bg-[#0F3D2E] px-5 text-sm font-bold text-white">Search</button>
            </div>
          )}

          {loading ? (
            <div className="h-48 animate-pulse rounded-[24px] border border-[#E5E7EB] bg-white" />
          ) : tab === "providers" ? (
            <div className="grid gap-4">
              {providers.map((provider) => (
                <article key={provider._id} className="rounded-[24px] border border-[#E5E7EB] bg-white p-4 sm:p-5">
                  <Link href={`/ops-7a9d/users/${provider._id}`} className="group flex items-start gap-3">
                    <span className="h-14 w-14 shrink-0 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center font-display text-lg">
                      {(provider.name || "Provider").split(/\s+/).slice(0, 2).map((part: string) => part[0]?.toUpperCase()).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <p className="showroom-kicker">Provider application</p>
                      <span className="mt-1 block font-display text-xl text-[#14171A] group-hover:text-[#0F3D2E]">{provider.name}</span>
                      <span className="block truncate text-sm text-[#64748B]">{provider.email}</span>
                      <span className="mt-2 inline-flex rounded-full bg-[#F6F5F2] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        {provider.providerApprovalStatus}
                      </span>
                      {provider.verificationStatus === "verified" && (
                        <span className="ml-2 inline-flex rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[10px] font-bold text-[#065F46]">Identity verified</span>
                      )}
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#0F3D2E]" />
                  </Link>
                  {provider.verificationDocs?.cnicFront && (
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {["cnicFront", "cnicBack", "licenseFront", "licenseBack"].map((key) =>
                        provider.verificationDocs?.[key] ? (
                          <a key={key} href={provider.verificationDocs[key]} target="_blank" rel="noopener noreferrer">
                            <img src={provider.verificationDocs[key]} alt={key} className="h-24 w-full rounded-[12px] border border-[#E5E7EB] object-cover" />
                            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{key.replace(/([A-Z])/g, " $1")}</p>
                          </a>
                        ) : null
                      )}
                    </div>
                  )}
                  {provider.providerApprovalStatus !== "approved" && (
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button type="button" onClick={() => reviewProvider(provider._id, "approve")} className="min-h-[44px] rounded-full bg-[#059669] px-5 text-sm font-bold text-white">Approve Provider</button>
                      <button type="button" onClick={() => reviewProvider(provider._id, "reject", "Please update your provider documents and apply again.")} className="min-h-[44px] rounded-full border border-[#DC2626] px-5 text-sm font-bold text-[#DC2626]">Reject</button>
                    </div>
                  )}
                </article>
              ))}
              {providers.length === 0 && (
                <div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8 text-sm text-[#64748B]">No provider applications found.</div>
              )}
            </div>
          ) : tab === "verification" ? (
            <div className="space-y-4">
              {verification.users.map((user) => (
                <article key={user._id} className="rounded-[24px] border border-[#E5E7EB] bg-white p-4 sm:p-5">
                  <Link href={`/ops-7a9d/users/${user._id}`} className="group flex items-start gap-3">
                    <span className="h-14 w-14 shrink-0 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center font-display text-lg">
                      {(user.name || "User").split(/\s+/).slice(0, 2).map((part: string) => part[0]?.toUpperCase()).join("")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <p className="showroom-kicker">Renter / Provider</p>
                      <span className="mt-1 block font-display text-xl text-[#14171A] group-hover:text-[#0F3D2E]">{user.name}</span>
                      <span className="block truncate text-sm text-[#64748B]">{user.email}</span>
                      <span className="mt-2 inline-flex rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#92400E]">Under review</span>
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#0F3D2E]" />
                  </Link>
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {["cnicFront", "cnicBack", "licenseFront", "licenseBack"].map((key) =>
                      user.verificationDocs?.[key] ? (
                        <a key={key} href={user.verificationDocs[key]} target="_blank" rel="noopener noreferrer">
                          <img src={user.verificationDocs[key]} alt={key} className="h-24 w-full rounded-[12px] border border-[#E5E7EB] object-cover" />
                          <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{key.replace(/([A-Z])/g, " $1")}</p>
                        </a>
                      ) : null
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={() => reviewVerification("user", user._id, "approve")} className="min-h-[44px] rounded-full bg-[#059669] px-5 text-sm font-bold text-white">Approve</button>
                    <button type="button" onClick={() => reviewVerification("user", user._id, "reject", "Please upload clearer documents.")} className="min-h-[44px] rounded-full border border-[#DC2626] px-5 text-sm font-bold text-[#DC2626]">Reject</button>
                  </div>
                </article>
              ))}
              {verification.vehicles.map((vehicle) => (
                <article key={vehicle._id} className="rounded-[24px] border border-[#E5E7EB] bg-white p-4 sm:p-5">
                  <Link href={`/ops-7a9d/vehicles/${vehicle._id}`} className="group flex items-start justify-between gap-3">
                    <span>
                      <p className="showroom-kicker">Vehicle papers</p>
                      <span className="mt-1 block font-display text-xl text-[#14171A] group-hover:text-[#0F3D2E]">{vehicle.name}</span>
                      {vehicle.provider?.name && <span className="mt-1 block text-sm text-[#64748B]">Provider: {vehicle.provider.name}</span>}
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0 text-[#0F3D2E]" />
                  </Link>
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {vehicle.registrationDocs.map((src: string, index: number) => (
                      <a key={index} href={src} target="_blank" rel="noopener noreferrer">
                        <img src={src} alt={`Registration ${index + 1}`} className="h-24 w-full rounded-[12px] border border-[#E5E7EB] object-cover" />
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Document {index + 1}</p>
                      </a>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" onClick={() => reviewVerification("vehicle", vehicle._id, "approve")} className="min-h-[44px] rounded-full bg-[#059669] px-5 text-sm font-bold text-white">Approve</button>
                    <button type="button" onClick={() => reviewVerification("vehicle", vehicle._id, "reject", "Please upload clearer registration documents.")} className="min-h-[44px] rounded-full border border-[#DC2626] px-5 text-sm font-bold text-[#DC2626]">Reject</button>
                  </div>
                </article>
              ))}
              {verification.users.length === 0 && verification.vehicles.length === 0 && (
                <div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8 text-sm text-[#64748B]">No verification requests waiting.</div>
              )}
            </div>
          ) : tab === "disputes" ? (
            <div className="grid gap-4">
              {disputes.map((item) => (
                <article key={item._id} className="rounded-[24px] border border-[#E5E7EB] bg-white p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="showroom-kicker">Damage dispute</p>
                      <h2 className="mt-1 font-display text-xl">{item.vehicleName}</h2>
                      <p className="mt-2 text-sm text-[#64748B]">{item.damageReport?.description || "Damage report"}</p>
                    </div>
                    <span className="rounded-full bg-[#FEE2E2] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#991B1B]">Under review</span>
                  </div>
                  {(item.pickupProof?.photos || item.returnProof?.photos) && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      {(["pickup", "return"] as const).map((kind) => {
                        const proof = kind === "pickup" ? item.pickupProof : item.returnProof;
                        const photo = proof?.photos?.front || proof?.photos?.back || proof?.photos?.left || proof?.photos?.right;
                        return (
                          <div key={kind}>
                            {photo ? <img src={photo} alt={`${kind} proof`} className="h-28 w-full rounded-[12px] border border-[#E5E7EB] object-cover" /> : <div className="h-28 rounded-[12px] border border-dashed border-[#CBD5E1] bg-[#F6F5F2]" />}
                            <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{kind} proof</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-bold text-[#0F3D2E]">Deposit: PKR {Number(item.deposit || 0).toLocaleString("en-PK")}</p>
                    <button type="button" onClick={() => setDecisionTarget(item)} className="min-h-[44px] rounded-full border border-[#0F3D2E] px-5 text-sm font-bold text-[#0F3D2E]">Resolve Dispute</button>
                  </div>
                </article>
              ))}
              {disputes.length === 0 && <div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8 text-sm text-[#64748B]">No active damage disputes.</div>}
            </div>
          ) : tab === "bookings" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  ["Held safely", bookingData.summary.heldSafely || 0],
                  ["Platform fees", bookingData.summary.platformFeesEarned || 0],
                  ["Payouts waiting", bookingData.summary.payoutsWaiting || 0],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-[20px] border border-[#E5E7EB] bg-white p-5">
                    <p className="showroom-kicker">{label}</p>
                    <p className="mt-2 font-display text-2xl text-[#0F3D2E]">
                      {label === "Payouts waiting" ? String(value) : `PKR ${Number(value).toLocaleString("en-PK")}`}
                    </p>
                  </div>
                ))}
              </div>
              {bookingData.bookings.map((item) => (
                <div key={item._id} className="rounded-[20px] border border-[#E5E7EB] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-lg">{item.vehicleName}</p>
                    <p className="text-xs text-[#64748B]">{item.status} · {item.paymentState}</p>
                    <p className="mt-1 text-sm font-bold text-[#0F3D2E]">PKR {Number(item.totalprice || 0).toLocaleString("en-PK")}</p>
                  </div>
                  {item.status === "Completed" && item.paymentState !== "released_to_owner" && (
                    <button type="button" onClick={() => releasePayout(item._id)} className="min-h-[44px] rounded-full bg-[#0F3D2E] px-5 text-sm font-bold text-white">Mark Payout Released</button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-4">
              <div>
                <p className="showroom-kicker mb-3">Users &amp; Providers</p>
                {users.map((item) => (
                  <div key={item._id} className="mb-3 rounded-[20px] border border-[#E5E7EB] bg-white p-4 flex items-center justify-between gap-3">
                    <Link href={`/ops-7a9d/users/${item._id}`} className="min-w-0 flex-1 flex items-center gap-3 group">
                      <span className="h-12 w-12 shrink-0 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center font-display text-lg">
                        {(item.name || "User").split(/\s+/).slice(0, 2).map((part: string) => part[0]?.toUpperCase()).join("")}
                      </span>
                      <span className="min-w-0">
                        <span className="block font-bold text-sm text-[#14171A] group-hover:text-[#0F3D2E]">{item.name}</span>
                        <span className="block truncate text-xs text-[#64748B]">{item.email}</span>
                        <span className="mt-1 inline-flex rounded-full bg-[#F6F5F2] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">{item.role}</span>
                      </span>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={`/ops-7a9d/users/${item._id}`} aria-label={`Open ${item.name} details`} className="h-11 w-11 rounded-full border border-[#E5E7EB] flex items-center justify-center text-[#0F3D2E]">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <button type="button" onClick={() => toggleUser(item._id, !item.suspended)} className={`min-h-[44px] rounded-full px-4 text-xs font-bold ${item.suspended ? "bg-[#ECFDF5] text-[#065F46]" : "border border-[#DC2626] text-[#DC2626]"}`}>
                        {item.suspended ? "Unsuspend" : "Suspend"}
                      </button>
                    </div>
                  </div>
                ))}
                {users.length === 0 && <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 text-sm text-[#64748B]">No users found.</div>}
              </div>
              <div>
                <p className="showroom-kicker mb-3">Vehicles</p>
                {vehicles.map((item) => (
                  <div key={item._id} className="mb-3 rounded-[20px] border border-[#E5E7EB] bg-white p-4 flex items-center justify-between gap-3">
                    <Link href={`/ops-7a9d/vehicles/${item._id}`} className="min-w-0 flex-1 flex items-center gap-3 group">
                      {item.image?.[0] ? (
                        <img src={item.image[0]} alt={item.name} className="h-16 w-20 shrink-0 rounded-[12px] object-cover" />
                      ) : (
                        <span className="h-16 w-20 shrink-0 rounded-[12px] bg-[#F6F5F2] border border-[#E5E7EB]" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-sm text-[#14171A] group-hover:text-[#0F3D2E]">{item.name}</span>
                        <span className="block text-xs text-[#64748B]">{item.model} · {item.city || "City not listed"}</span>
                        <span className="mt-1 inline-flex rounded-full bg-[#F6F5F2] px-2 py-1 text-[10px] font-bold text-[#64748B]">{item.docVerificationStatus || "unverified"}</span>
                      </span>
                    </Link>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link href={`/ops-7a9d/vehicles/${item._id}`} aria-label={`Open ${item.name} details`} className="h-11 w-11 rounded-full border border-[#E5E7EB] flex items-center justify-center text-[#0F3D2E]">
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                      <button type="button" onClick={() => toggleFeature(item._id, !item.featured)} className={`min-h-[44px] rounded-full px-4 text-xs font-bold ${item.featured ? "bg-[#F97316] text-white" : "border border-[#0F3D2E] text-[#0F3D2E]"}`}>
                        {item.featured ? "Unfeature" : "Feature"}
                      </button>
                    </div>
                  </div>
                ))}
                {vehicles.length === 0 && <div className="rounded-[20px] border border-[#E5E7EB] bg-white p-6 text-sm text-[#64748B]">No vehicles found.</div>}
              </div>
            </div>
          )}
        </main>
      </div>

      <BottomSheet open={Boolean(decisionTarget)} onClose={() => setDecisionTarget(null)} title="Damage dispute" kicker="Admin decision">
        {decisionTarget && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(["no_deduction", "deduct", "full_deposit"] as const).map((item) => (
                <button key={item} type="button" onClick={() => setDecision(item)} className={`min-h-[48px] rounded-[14px] border px-3 text-xs font-bold ${decision === item ? "border-[#0F3D2E] bg-[#ECFDF5] text-[#0F3D2E]" : "border-[#E5E7EB] text-[#64748B]"}`}>
                  {item === "no_deduction" ? "No deduction" : item === "deduct" ? "Deduct amount" : "Full deposit"}
                </button>
              ))}
            </div>
            {decision === "deduct" && (
              <input type="number" min={0} max={decisionTarget.deposit} value={deduction} onChange={(event) => setDeduction(event.target.value)} placeholder={`Maximum PKR ${Number(decisionTarget.deposit).toLocaleString("en-PK")}`} className="h-[52px] w-full rounded-[14px] border border-[#E5E7EB] px-3 text-sm" />
            )}
            <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Resolution reason" className="w-full rounded-[14px] border border-[#E5E7EB] px-3 py-3 text-sm" />
            <button type="button" onClick={submitDispute} className="min-h-[52px] w-full rounded-full bg-[#0F3D2E] text-sm font-bold text-white">Resolve Dispute</button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
