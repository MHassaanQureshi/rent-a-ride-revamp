"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import BottomSheet from "@/app/components/motion/BottomSheet";

export default function AdminVehicleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    params.then(({ id: value }) => setId(value));
  }, [params]);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/admin/vehicles/${id}`)
      .then((response) => response.ok ? response.json() : null)
      .then((value) => setData(value))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  const suspendVehicle = async (suspended: boolean) => {
    if (suspended && !reason.trim()) {
      setError("A suspension reason is required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/vehicles/${id}/suspend`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended, reason: reason.trim() }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error?.message || "Could not update vehicle suspension.");
        return;
      }
      setData((current: any) => ({
        ...current,
        isSuspended: payload.isSuspended,
        suspendedReason: payload.suspendedReason,
      }));
      setSuspendOpen(false);
      setReason("");
    } finally {
      setBusy(false);
    }
  };

  const deleteVehicle = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/vehicles/${id}`, { method: "DELETE" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error?.message || "Could not delete vehicle.");
        return;
      }
      window.location.href = "/ops-7a9d";
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-[1100px] px-4 py-10"><div className="h-64 animate-pulse rounded-[24px] bg-white border border-[#E5E7EB]" /></div>;
  if (!data) return <div className="mx-auto max-w-[1100px] px-4 py-10"><div className="rounded-[24px] border border-[#E5E7EB] bg-white p-8">Vehicle not found.</div></div>;

  return (
    <main className="mx-auto max-w-[1100px] px-4 sm:px-6 pb-16">
      <Link href="/ops-7a9d" className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-bold text-[#0F3D2E]">
        <ArrowLeft className="h-4 w-4" />Back to Admin
      </Link>

      <section className="mt-5 overflow-hidden rounded-[24px] border border-[#E5E7EB] bg-white">
        {data.image?.[0] ? <img src={data.image[0]} alt={data.name} className="h-[300px] sm:h-[420px] w-full object-cover" /> : <div className="h-[300px] bg-[#F6F5F2]" />}
        <div className="p-5 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="showroom-kicker">{data.Vehicletype} · {data.city || "City not listed"}</p>
              <h1 className="mt-1 font-display text-3xl">{data.name}</h1>
              <p className="mt-2 text-sm text-[#64748B]">{data.model} · {data.fuel_type} · {data.color}</p>
            </div>
            {data.docVerificationStatus === "verified" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46]"><Check className="h-3.5 w-3.5" />Verified vehicle</span>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Price", `PKR ${Number(data.price || 0).toLocaleString("en-PK")}/day`],
              ["Availability", data.availability || "Yes"],
              ["Driver mode", (data.driverMode || "self_drive").replaceAll("_", " ")],
              ["Booking mode", (data.bookingMode || "request_to_approve").replaceAll("_", " ")],
            ].map(([label, value]) => (
              <div key={label} className="rounded-[14px] bg-[#F6F5F2] border border-[#E5E7EB] p-3">
                <p className="showroom-kicker text-[9px]">{label}</p>
                <p className="mt-1 text-sm font-bold capitalize">{value}</p>
              </div>
            ))}
          </div>
          {data.description && <p className="mt-5 text-sm leading-relaxed text-[#64748B]">{data.description}</p>}
        </div>
      </section>

      {data.provider && (
        <section className="mt-5 rounded-[24px] border border-[#E5E7EB] bg-white p-5 sm:p-8">
          <p className="showroom-kicker mb-1">Listed by</p>
          <Link href={`/ops-7a9d/users/${data.provider._id}`} className="flex items-center justify-between gap-3 group">
            <div>
              <h2 className="font-display text-xl group-hover:text-[#0F3D2E]">{data.provider.name}</h2>
              <p className="mt-1 text-sm text-[#64748B]">{data.provider.email} · {data.provider.phone || "No phone"}</p>
            </div>
            <span className="rounded-full border border-[#E5E7EB] px-3 py-1.5 text-xs font-bold text-[#0F3D2E]">Open Provider</span>
          </Link>
        </section>
      )}

      {data.isSuspended && (
        <section className="mt-5 rounded-[24px] border border-[#DC2626]/30 bg-[#FEE2E2] p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-[#991B1B]">Suspended by Admin</p>
          <p className="mt-1 text-sm font-semibold text-[#991B1B]">{data.suspendedReason || "No reason provided."}</p>
        </section>
      )}

      <section className="mt-5 rounded-[24px] border border-[#E5E7EB] bg-white p-5 sm:p-8">
        <p className="showroom-kicker mb-1">Visibility controls</p>
        <h2 className="showroom-h3">Vehicle Status</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              setError("");
              setReason("");
              setSuspendOpen(true);
            }}
            className={`min-h-[48px] rounded-full px-5 text-sm font-bold ${data.isSuspended ? "border border-[#0F3D2E] text-[#0F3D2E]" : "bg-[#DC2626] text-white"}`}
          >
            {data.isSuspended ? "Unsuspend Vehicle" : "Suspend Vehicle"}
          </button>
          <button type="button" onClick={() => { setError(""); setDeleteOpen(true); }} className="min-h-[48px] rounded-full border border-[#DC2626] px-5 text-sm font-bold text-[#DC2626]">
            Delete Vehicle
          </button>
        </div>
      </section>

      <section className="mt-5 rounded-[24px] border border-[#E5E7EB] bg-white p-5 sm:p-8">
        <p className="showroom-kicker mb-1">Vehicle documents</p>
        <h2 className="showroom-h3">Registration Papers</h2>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {data.registrationDocs?.length ? data.registrationDocs.map((doc: any, index: number) => (
            <a key={index} href={typeof doc === "string" ? doc : doc.url} target="_blank" rel="noopener noreferrer">
              <img src={typeof doc === "string" ? doc : doc.url} alt={`Registration ${index + 1}`} className="h-32 w-full rounded-[14px] border border-[#E5E7EB] object-cover" />
              <p className="mt-2 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Document {index + 1}{typeof doc !== "string" && doc.expiryDate ? ` · Exp. ${new Date(doc.expiryDate).toLocaleDateString("en-PK")}` : ""}
              </p>
            </a>
          )) : (
            <div className="h-32 rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F6F5F2] p-3 flex items-end text-[11px] font-bold uppercase text-[#94A3B8]">No registration documents</div>
          )}
        </div>
      </section>
      <BottomSheet open={suspendOpen} onClose={() => setSuspendOpen(false)} title={data.isSuspended ? "Unsuspend Vehicle" : "Suspend Vehicle"} kicker="Visibility control">
        {data.isSuspended ? (
          <div>
            <p className="mb-4 text-sm text-[#64748B]">Unsuspend this vehicle and restore public visibility if its documents are valid.</p>
            {error && <p className="mb-3 text-sm font-medium text-[#DC2626]">{error}</p>}
            <button type="button" disabled={busy} onClick={() => suspendVehicle(false)} className="min-h-[52px] w-full rounded-full bg-[#0F3D2E] text-sm font-bold text-white disabled:opacity-50">
              Unsuspend Vehicle
            </button>
          </div>
        ) : (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Suspension reason
              <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Unverified documents" className="mt-1 w-full rounded-[14px] border border-[#E5E7EB] px-3 py-3 text-sm normal-case" />
            </label>
            {error && <p className="mt-3 text-sm font-medium text-[#DC2626]">{error}</p>}
            <button type="button" disabled={busy} onClick={() => suspendVehicle(true)} className="mt-4 min-h-[52px] w-full rounded-full bg-[#DC2626] text-sm font-bold text-white disabled:opacity-50">
              Suspend Vehicle
            </button>
          </div>
        )}
      </BottomSheet>

      <BottomSheet open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete Vehicle" kicker="Confirm deletion">
        <p className="mb-4 text-sm text-[#64748B]">
          This permanently removes the vehicle. Vehicles with active or ongoing bookings cannot be deleted.
        </p>
        {error && <p className="mb-3 text-sm font-medium text-[#DC2626]">{error}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" onClick={() => setDeleteOpen(false)} className="min-h-[48px] rounded-full border border-[#E5E7EB] text-sm font-bold">Cancel</button>
          <button type="button" disabled={busy} onClick={deleteVehicle} className="min-h-[48px] rounded-full bg-[#DC2626] text-sm font-bold text-white disabled:opacity-50">Delete Vehicle</button>
        </div>
      </BottomSheet>
    </main>
  );
}
