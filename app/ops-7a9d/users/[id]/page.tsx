"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

export default function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    params.then(({ id: value }) => setId(value));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/users/${id}`)
      .then((response) => response.ok ? response.json() : null)
      .then((value) => setData(value))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="mx-auto max-w-[1100px] px-4 py-10"><div className="h-64 animate-pulse rounded-[24px] bg-white border border-[#E5E7EB]" /></div>;
  if (!data) return <div className="mx-auto max-w-[1100px] px-4 py-10"><div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8">User not found.</div></div>;

  const initials = (data.name || "User").split(/\s+/).slice(0, 2).map((part: string) => part[0]?.toUpperCase()).join("");

  return (
    <main className="mx-auto max-w-[1100px] px-4 sm:px-6 pb-16">
      <Link href="/ops-7a9d" className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-bold text-[#0F3D2E]">
        <ArrowLeft className="h-4 w-4" />Back to Admin
      </Link>

      <section className="mt-5 rounded-[24px] border border-[#E5E7EB] bg-white p-5 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <span className="h-20 w-20 shrink-0 rounded-full bg-[#0F3D2E] text-white flex items-center justify-center font-display text-2xl">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="showroom-kicker">User profile</p>
            <h1 className="mt-1 font-display text-3xl text-[#14171A]">{data.name}</h1>
            <p className="mt-1 text-sm text-[#64748B]">{data.email}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F6F5F2] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#64748B]">{data.role}</span>
              {data.suspended && <span className="rounded-full bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#991B1B]">Suspended</span>}
              {data.verificationStatus === "verified" && <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46]"><Check className="h-3.5 w-3.5" />Verified</span>}
            </div>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E5E7EB] pt-6">
          <div><p className="showroom-kicker mb-1">Phone</p><p className="text-sm font-semibold">{data.phone || "Not provided"}</p></div>
          <div><p className="showroom-kicker mb-1">Address</p><p className="text-sm font-semibold">{data.address || "Not provided"}</p></div>
          <div><p className="showroom-kicker mb-1">Identity status</p><p className="text-sm font-semibold capitalize">{(data.verificationStatus || "unverified").replaceAll("_", " ")}</p></div>
          {data.role === "provider" && <div><p className="showroom-kicker mb-1">Provider status</p><p className="text-sm font-semibold capitalize">{(data.providerApprovalStatus || "pending").replaceAll("_", " ")}</p></div>}
        </div>
      </section>

      <section className="mt-5 rounded-[24px] border border-[#E5E7EB] bg-white p-5 sm:p-8">
        <p className="showroom-kicker mb-1">Identity documents</p>
        <h2 className="showroom-h3">Uploaded Papers</h2>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {["cnicFront", "cnicBack", "licenseFront", "licenseBack"].map((key) => (
            data.verificationDocs?.[key] ? (
              <a key={key} href={data.verificationDocs[key]} target="_blank" rel="noopener noreferrer" className="block">
                <img src={data.verificationDocs[key]} alt={key} className="h-32 w-full rounded-[14px] border border-[#E5E7EB] object-cover" />
                <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">{key.replace(/([A-Z])/g, " $1")}</p>
              </a>
            ) : (
              <div key={key} className="h-32 rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F6F5F2] p-3 flex items-end text-[11px] font-bold uppercase text-[#94A3B8]">
                {key.replace(/([A-Z])/g, " $1")} missing
              </div>
            )
          ))}
        </div>
        {data.verificationNote && <p className="mt-4 rounded-[14px] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B]">Note: {data.verificationNote}</p>}
      </section>

      {data.role === "provider" && (
        <section className="mt-5">
          <div className="mb-3 flex items-end justify-between">
            <div><p className="showroom-kicker mb-1">Provider inventory</p><h2 className="showroom-h3">Listed Vehicles</h2></div>
            <p className="text-sm font-bold text-[#64748B]">{data.vehicles.length}</p>
          </div>
          {data.vehicles.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.vehicles.map((vehicle: any) => (
                <Link key={vehicle._id} href={`/ops-7a9d/vehicles/${vehicle._id}`} className="overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white group">
                  {vehicle.image?.[0] ? <img src={vehicle.image[0]} alt={vehicle.name} className="h-44 w-full object-cover" /> : <div className="h-44 bg-[#F6F5F2]" />}
                  <div className="p-5">
                    <p className="showroom-kicker">{vehicle.Vehicletype} · {vehicle.city || "City not listed"}</p>
                    <h3 className="mt-1 font-display text-xl group-hover:text-[#0F3D2E]">{vehicle.name}</h3>
                    <p className="mt-2 text-xs text-[#64748B]">{vehicle.docVerificationStatus || "unverified"} · PKR {Number(vehicle.price || 0).toLocaleString("en-PK")}/day</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8 text-sm text-[#64748B]">This provider has not listed any vehicles yet.</div>
          )}
        </section>
      )}
    </main>
  );
}
