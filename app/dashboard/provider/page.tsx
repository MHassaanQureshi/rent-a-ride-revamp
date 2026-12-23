"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Edit3, PauseCircle, PlayCircle, Plus, Trash2 } from "lucide-react";
import DashboardNav from "@/app/components/DashboardNav";
import BookingReceived from "@/app/components/BookingReceived";
import Bookings from "@/app/components/Bookings";
import ConfirmModal from "@/app/components/ConfirmModal";
import CountUpStat from "@/app/components/motion/CountUpStat";
import { useToast } from "@/app/components/ToastProvider";
import { useCurrency } from "@/app/components/CurrencyProvider";
import { formatShortDate } from "@/lib/constants";
import OwnerCalendar from "@/app/components/OwnerCalendar";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

interface VehicleType {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  availability: string;
  description: string;
  price: number;
  image: string[];
  fromavailabilityDate: string;
  toavailabilityDate: string;
  isSuspended?: boolean;
  suspendedReason?: string;
  docVerificationStatus?: string;
  registrationDocs?: any[];
}

interface ProviderStats {
  vehiclesListed: number;
  pendingRequests: number;
  activeBookings: number;
  overdueCount: number;
  completedBookings: number;
  earnings: number;
}

export default function ProviderDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const { formatPrice } = useCurrency();

  const [vehicles, setVehicles] = useState<VehicleType[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [earnings, setEarnings] = useState<{ totalEarned: number; pendingPayouts: number; completedTrips: number } | null>(null);
  const [providerApprovalStatus, setProviderApprovalStatus] = useState<string>("approved");
  const [providerExpiredDocs, setProviderExpiredDocs] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{
    vehicle: VehicleType;
    forceMessage?: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [calendarTarget, setCalendarTarget] = useState<VehicleType | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/dashboard/provider");
    } else if (status === "authenticated" && session?.user?.role === "user") {
      router.push("/dashboard/user");
    }
  }, [status, session, router]);

  const fetchVehicles = useCallback(async () => {
    setVehiclesLoading(true);
    try {
      const res = await fetch("/api/vehicles/my");
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data)) {
        setVehicles(data);
      } else {
        setVehicles([]);
      }
    } catch {
      setVehicles([]);
    } finally {
      setVehiclesLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/provider/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch {
      // Leave stats null on error rather than inventing numbers
    }
  }, []);

  const fetchEarnings = useCallback(async () => {
    try {
      const res = await fetch("/api/provider/earnings");
      if (res.ok) setEarnings(await res.json());
    } catch {
      setEarnings(null);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "provider") {
      fetchVehicles();
      fetchStats();
      fetchEarnings();
      fetch("/api/user/my")
        .then((response) => response.ok ? response.json() : null)
        .then((data) => {
          if (data?.providerApprovalStatus) setProviderApprovalStatus(data.providerApprovalStatus);
          setProviderExpiredDocs(getProviderExpiredDocuments(data));
        })
        .catch(() => undefined);
    }
  }, [status, session, fetchVehicles, fetchStats, fetchEarnings]);

  const toggleAvailability = async (v: VehicleType) => {
    const next = v.availability === "No" ? "Yes" : "No";
    setBusyId(v._id);
    try {
      const res = await fetch(`/api/vehicles/${v._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ availability: next }),
      });
      if (res.ok) {
        toastSuccess(next === "Yes" ? "Vehicle resumed." : "Vehicle paused.");
        setVehicles((prev) =>
          prev.map((item) => (item._id === v._id ? { ...item, availability: next } : item))
        );
      } else {
        const data = await res.json().catch(() => null);
        toastError(data?.error?.message || "Could not update availability.");
      }
    } catch {
      toastError("Network error updating availability.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDeleteVehicle = async (force = false) => {
    if (!deleteTarget) return;
    const id = deleteTarget.vehicle._id;
    setBusyId(id);
    try {
      const res = await fetch(`/api/vehicles/${id}${force ? "?force=true" : ""}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);

      if (res.status === 409 && data?.error?.code === "ACTIVE_BOOKINGS") {
        setDeleteTarget({
          vehicle: deleteTarget.vehicle,
          forceMessage: data.error.message,
        });
        return;
      }

      if (res.ok) {
        toastSuccess("Vehicle deleted successfully.");
        setVehicles((prev) => prev.filter((item) => item._id !== id));
        fetchStats();
        setDeleteTarget(null);
      } else {
        toastError(data?.error?.message || "Vehicle not deleted.");
        setDeleteTarget(null);
      }
    } catch {
      toastError("Failed to delete vehicle.");
      setDeleteTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418] pb-20">
      {/* Dark Top Band */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-12 border-b border-[#2C323A]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <p className="poster-kicker text-[#F5C518] mb-2">
              {session?.user?.name ? `Logged in as ${session.user.name}` : "Provider"}
            </p>
            <h1 className="poster-h1 text-[#F4F1EA]">Provider Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/add-vehicles"
              className="min-h-[44px] px-5 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Vehicle
            </Link>
            <a
              href="#receive"
              className="min-h-[44px] px-5 border border-[#434A54] hover:border-[#F5C518] text-[#F4F1EA] rounded-[6px] font-semibold text-sm inline-flex items-center transition-colors"
            >
              View Requests
            </a>
          </div>
        </div>
      </section>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 md:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="lg:col-span-3">
            <DashboardNav />
          </aside>

          <main className="lg:col-span-9 space-y-12">
            {providerExpiredDocs.length > 0 && (
              <div className="rounded-[24px] border border-[#DC2626]/30 bg-[#FEE2E2] p-6">
                <p className="showroom-kicker mb-1 text-[#991B1B]">Document Expired</p>
                <h2 className="showroom-h3 text-[#14171A]">Your vehicles are hidden until renewal</h2>
                <p className="mt-2 text-sm text-[#991B1B]">
                  Expired: {providerExpiredDocs.join(", ")}. Renew and resubmit these documents for approval.
                </p>
                <Link href="/profile" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#DC2626] px-5 text-sm font-bold text-white">
                  Upload Renewed Documents
                </Link>
              </div>
            )}
            {providerApprovalStatus !== "approved" && (
              <div className="rounded-[24px] border border-[#D97706]/30 bg-[#FEF3C7] p-6">
                <p className="showroom-kicker mb-1 text-[#92400E]">Provider approval</p>
                <h2 className="showroom-h3 text-[#14171A]">
                  {providerApprovalStatus === "rejected" ? "Application rejected" : "Waiting for Super Admin approval"}
                </h2>
                <p className="mt-2 text-sm text-[#64748B]">
                  You can prepare identity documents in Profile, but vehicle listing access opens after approval.
                </p>
                <Link href="/profile" className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#0F3D2E] px-5 text-sm font-bold text-white">
                  Open Profile
                </Link>
              </div>
            )}
            {/* Real Stats Strip from Live DB */}
            {stats && (
              <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#D8D2C4] rounded-[6px] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#D8D2C4]">
                <div className="p-5">
                  <p className="poster-kicker text-[#5B616B]">Vehicles Listed</p>
                  <p className="font-display text-4xl text-[#111418] mt-1">
                    <CountUpStat value={stats.vehiclesListed} />
                  </p>
                </div>
                <div className="p-5">
                  <p className="poster-kicker text-[#5B616B]">Pending</p>
                  <p className="font-display text-4xl text-[#111418] mt-1">
                    <CountUpStat value={stats.pendingRequests} />
                  </p>
                </div>
                <div className="p-5">
                  <p className="poster-kicker text-[#5B616B]">Active</p>
                  <p className="font-display text-4xl text-[#111418] mt-1">
                    <CountUpStat value={stats.activeBookings} />
                  </p>
                </div>
                <div className={`p-5 ${stats.overdueCount > 0 ? "bg-[#C2412D]/[0.07]" : ""}`}>
                  <p className={`poster-kicker ${stats.overdueCount > 0 ? "text-[#C2412D]" : "text-[#5B616B]"}`}>
                    Overdue
                  </p>
                  <p className={`font-display text-4xl mt-1 ${stats.overdueCount > 0 ? "text-[#C2412D]" : "text-[#111418]"}`}>
                    <CountUpStat value={stats.overdueCount} />
                  </p>
                </div>
                <div className="p-5 col-span-2 sm:col-span-1">
                  <p className="poster-kicker text-[#5B616B]">Completed</p>
                  <p className="font-display text-4xl text-[#111418] mt-1">
                    <CountUpStat value={stats.completedBookings} />
                  </p>
                </div>
              </div>
            )}

            {earnings && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  ["Total earned", earnings.totalEarned, earnings.completedTrips === 0 ? "No completed trips yet" : ""],
                  ["Pending payouts", earnings.pendingPayouts, ""],
                  ["Completed trips", earnings.completedTrips, ""],
                ].map(([label, value, empty]) => (
                  <div key={String(label)} className="rounded-[24px] border border-[#E5E7EB] bg-white p-5">
                    <p className="showroom-kicker">{label}</p>
                    <p className="mt-2 font-display text-3xl text-[#0F3D2E]">
                      {label === "Completed trips" ? String(value) : formatPrice(Number(value))}
                    </p>
                    {empty && <p className="mt-1 text-xs text-[#64748B]">{empty}</p>}
                  </div>
                ))}
              </div>
            )}

            {/* Incoming Bookings */}
            <BookingReceived onStatsChange={fetchStats} />

            {/* Provider as Renter Bookings */}
            <Bookings />

            {/* Your Vehicles */}
            <section id="vehicle" className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                <div>
                  <p className="poster-kicker text-[#5B616B]">Fleet Management</p>
                  <h2 className="poster-h2 text-[#111418] mt-1">Your Vehicles</h2>
                </div>
                <Link
                  href="/add-vehicles"
                  className="min-h-[40px] px-4 bg-[#0D0F12] text-[#F4F1EA] hover:bg-[#2A2F36] rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F5C518]" />
                  Add Vehicle
                </Link>
              </div>

              {vehiclesLoading ? (
                <div className="h-40 bg-white border border-[#D8D2C4] rounded-[6px] animate-pulse" />
              ) : vehicles.length === 0 ? (
                <div className="bg-white border border-dashed border-[#D8D2C4] rounded-[6px] p-12 text-center">
                  <p className="text-base text-[#5B616B] mb-4">
                    No vehicles found. Add your first vehicle!
                  </p>
                  <Link
                    href="/add-vehicles"
                    className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add Vehicle
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {vehicles.map((v) => {
                    const active = v.availability !== "No";
                    const expiredVehicleDocs = getVehicleExpiredDocuments(v);
                    return (
                      <div
                        key={v._id}
                        className="bg-white border border-[#D8D2C4] rounded-[6px] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          {v.image?.[0] && (
                            <img
                              src={v.image[0]}
                              alt={v.name}
                              className="w-full sm:w-28 h-36 sm:h-20 object-cover rounded-[4px] border border-[#D8D2C4] shrink-0"
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="poster-h3 text-[#111418]">{v.name}</h3>
                              <span
                                className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase tracking-wider ${
                                  active
                                    ? "bg-[#1F7A4D]/15 text-[#175C3A] border border-[#1F7A4D]/40"
                                    : "bg-[#C2412D]/15 text-[#9A3120] border border-[#C2412D]/40"
                                }`}
                              >
                                {active ? "Yes" : "Paused"}
                              </span>
                            </div>
                            <p className="text-sm text-[#5B616B] mt-1">
                              Model: <span className="font-semibold text-[#111418]">{v.model}</span>
                              {" · "}
                              {v.color} · {v.fuel_type} ·{" "}
                              <span className="font-bold text-[#111418]">
                                {formatPrice(v.price, { compact: true })}/day
                              </span>
                            </p>
                            <p className="text-xs text-[#5B616B] mt-0.5">
                              {formatShortDate(v.fromavailabilityDate)} –{" "}
                              {formatShortDate(v.toavailabilityDate)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setCalendarTarget(v)}
                            className="min-h-[40px] px-3.5 border border-[#0F3D2E] text-[#0F3D2E] rounded-[4px] text-xs font-bold uppercase tracking-wider"
                          >
                            Calendar
                          </button>
                          <Link
                            href={`/editvehicle/${v._id}`}
                            className="min-h-[40px] px-3.5 bg-[#0D0F12] text-[#F4F1EA] hover:bg-[#2A2F36] rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === v._id}
                            onClick={() => toggleAvailability(v)}
                            className="min-h-[40px] px-3.5 border border-[#111418] text-[#111418] hover:bg-[#E9E4D8] rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            {active ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5" />
                                Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5" />
                                Resume
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === v._id}
                            onClick={() => setDeleteTarget({ vehicle: v })}
                            className="min-h-[40px] px-3.5 bg-[#C2412D] hover:bg-[#A63523] text-[#F4F1EA] rounded-[4px] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </main>
        </div>
      </div>

      <OwnerCalendar
        open={Boolean(calendarTarget)}
        vehicleId={calendarTarget?._id || ""}
        vehicleName={calendarTarget?.name || ""}
        onClose={() => setCalendarTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.forceMessage
            ? "Active bookings detected"
            : "Delete this vehicle?"
        }
        description={
          deleteTarget?.forceMessage ||
          `Permanently delete ${deleteTarget?.vehicle.name || "this vehicle"} and its associated bookings?`
        }
        confirmLabel={deleteTarget?.forceMessage ? "Delete Anyway" : "Delete"}
        danger
        loading={Boolean(busyId)}
        onConfirm={() => confirmDeleteVehicle(Boolean(deleteTarget?.forceMessage))}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
