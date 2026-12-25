"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CalendarCheck,
  CalendarDays,
  Car,
  Check,
  ClipboardList,
  Edit3,
  LayoutDashboard,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
} from "lucide-react";
import DashboardShell, {
  DashboardCard,
  StatCards,
  StatusOverview,
  SummarySkeleton,
  useDashboardTab,
  type DashboardTab,
} from "@/app/components/DashboardShell";
import BookingReceived from "@/app/components/BookingReceived";
import Bookings from "@/app/components/Bookings";
import ConfirmModal from "@/app/components/ConfirmModal";
import { useToast } from "@/app/components/ToastProvider";
import { useCurrency } from "@/app/components/CurrencyProvider";
import { BOOKING_STATUSES, formatShortDate } from "@/lib/constants";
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

const TABS: DashboardTab[] = [
  { key: "summary", label: "Summary", icon: LayoutDashboard },
  { key: "requests", label: "Requests", icon: ClipboardList },
  { key: "vehicles", label: "Vehicles", icon: Car },
  { key: "trips", label: "My trips", icon: CalendarCheck },
];

export default function ProviderDashboardPage() {
  return (
    <Suspense fallback={null}>
      <ProviderDashboard />
    </Suspense>
  );
}

function ProviderDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { success: toastSuccess, error: toastError } = useToast();
  const { formatPrice } = useCurrency();

  const { tab, openTab } = useDashboardTab(TABS);
  const [requestFilter, setRequestFilter] = useState("all");
  const openRequests = (filter: string) => {
    setRequestFilter(filter);
    openTab("requests");
  };

  const [vehicles, setVehicles] = useState<VehicleType[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(true);
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [statsFailed, setStatsFailed] = useState(false);
  const [earnings, setEarnings] = useState<{ totalEarned: number; pendingPayouts: number; completedTrips: number; feePercent: number } | null>(null);
  const [providerApprovalStatus, setProviderApprovalStatus] = useState<string>("approved");
  const [providerExpiredDocs, setProviderExpiredDocs] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<{
    vehicle: VehicleType;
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
      if (res.ok) setStats(await res.json());
      setStatsFailed(!res.ok);
    } catch {
      // Leave stats null on error rather than inventing numbers
      setStatsFailed(true);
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

  const confirmDeleteVehicle = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.vehicle._id;
    setBusyId(id);
    try {
      const res = await fetch(`/api/vehicles/${id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => null);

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
    <>
      <DashboardShell
        title={session?.user?.name ? `${session.user.name.split(" ")[0]}'s dashboard` : "Dashboard"}
        subtitle={stats ? `${stats.vehiclesListed} ${stats.vehiclesListed === 1 ? "vehicle" : "vehicles"} listed` : undefined}
        tabs={TABS}
        tab={tab}
        onTab={(key) => (key === "requests" ? openRequests("all") : openTab(key))}
        action={
          <Link
            href="/add-vehicles"
            className="shrink-0 min-h-[44px] px-4 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add vehicle
          </Link>
        }
      >
            {providerExpiredDocs.length > 0 && (
              <div className="rounded-[14px] border border-[#DC2626]/30 bg-[#FEE2E2] p-6">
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
              <div className="rounded-[14px] border border-[#D97706]/30 bg-[#FEF3C7] p-6">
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
            {tab === "summary" && !stats && !statsFailed && <SummarySkeleton />}
            {tab === "summary" && !stats && statsFailed && (
              <DashboardCard title="Your numbers could not be loaded">
                <button
                  type="button"
                  onClick={fetchStats}
                  className="mt-3 min-h-[44px] px-5 bg-[#0F3D2E] text-white rounded-full text-sm font-semibold"
                >
                  Try again
                </button>
              </DashboardCard>
            )}
            {tab === "summary" && stats && (
              <>
                <StatCards
                  cards={[
                    { value: stats.completedBookings, label: "completed", note: "all time", tone: "green", icon: Check, onClick: () => openRequests("group:completed") },
                    { value: stats.activeBookings, label: "in progress", note: "accepted or on the road", tone: "blue", icon: Car, onClick: () => openRequests("group:active") },
                    { value: stats.pendingRequests, label: "pending", note: "to confirm or pay", tone: "purple", icon: Plus, onClick: () => openRequests("group:pending") },
                    { value: stats.overdueCount, label: "overdue", note: "past the return date", tone: stats.overdueCount > 0 ? "red" : "gray", icon: CalendarDays, onClick: () => openRequests(BOOKING_STATUSES.OVERDUE) },
                  ]}
                />
                <div className="grid gap-4 lg:gap-6 md:grid-cols-2 md:items-start">
                  <StatusOverview
                    unit={stats.pendingRequests + stats.activeBookings + stats.completedBookings === 1 ? "booking" : "bookings"}
                    slices={[
                      { label: "Pending", value: stats.pendingRequests, color: "#C9D1DB", onClick: () => openRequests("group:pending") },
                      { label: "In progress", value: stats.activeBookings, color: "#2F80ED", onClick: () => openRequests("group:active") },
                      { label: "Completed", value: stats.completedBookings, color: "#4BCE97", onClick: () => openRequests("group:completed") },
                    ]}
                  />
                  {earnings && (
                    <DashboardCard title="Earnings">
                      <p className="mt-3 text-3xl font-bold">{formatPrice(earnings.totalEarned)}</p>
                      <p className="text-xs text-[#526072]">
                        {earnings.completedTrips === 0
                          ? "No completed trips yet"
                          : `earned from ${earnings.completedTrips} completed ${earnings.completedTrips === 1 ? "trip" : "trips"}`}
                      </p>
                      <p className="mt-4 pt-3 border-t border-[#E8EDF3] flex justify-between text-[15px] font-medium">
                        Waiting to be paid out
                        <span className="font-semibold">{formatPrice(earnings.pendingPayouts)}</span>
                      </p>
                      <p className="mt-3 text-xs text-[#526072]">
                        Amounts are your share, after the {earnings.feePercent}% platform fee on new bookings.
                      </p>
                    </DashboardCard>
                  )}
                </div>
              </>
            )}

            {tab === "requests" && (
              <BookingReceived key={requestFilter} initialFilter={requestFilter} onStatsChange={fetchStats} />
            )}

            {tab === "trips" && <Bookings />}

            {/* Your Vehicles */}
            {tab === "vehicles" && (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
                  <h2 className="text-lg sm:text-xl font-bold text-[#14171A] mt-1">Your Vehicles</h2>
              </div>

              {vehiclesLoading ? (
                <div className="h-40 bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] animate-pulse" />
              ) : vehicles.length === 0 ? (
                <div className="bg-white border border-dashed border-[#DDE5EE] rounded-[14px] p-12 text-center">
                  <p className="text-base text-[#526072] mb-4">
                    No vehicles found. Add your first vehicle!
                  </p>
                  <Link
                    href="/add-vehicles"
                    className="min-h-[44px] px-6 bg-[#0F3D2E] text-white rounded-[14px] font-bold text-sm inline-flex items-center gap-2"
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
                        className="bg-white rounded-[14px] shadow-[0_1px_3px_rgba(20,40,80,0.10)] p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                          {v.image?.[0] && (
                            <img
                              src={v.image[0]}
                              alt={v.name}
                              className="w-full sm:w-28 h-36 sm:h-20 object-cover rounded-[10px] border border-[#DDE5EE] shrink-0"
                            />
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base sm:text-lg font-bold text-[#14171A]">{v.name}</h3>
                              <span
                                className={`px-2 py-0.5 rounded-[3px] text-[10px] font-bold uppercase tracking-wider ${
                                  active
                                    ? "bg-[#1F7A4D]/15 text-[#175C3A] border border-[#1F7A4D]/40"
                                    : "bg-[#C2412D]/15 text-[#9A3120] border border-[#C2412D]/40"
                                }`}
                              >
                                {active ? "Available" : "Paused"}
                              </span>
                            </div>
                            <p className="text-sm text-[#526072] mt-1">
                              Model: <span className="font-semibold text-[#14171A]">{v.model}</span>
                              {" · "}
                              {v.color} · {v.fuel_type} ·{" "}
                              <span className="font-bold text-[#14171A]">
                                {formatPrice(v.price, { compact: true })}/day
                              </span>
                            </p>
                            <p className="text-xs text-[#526072] mt-0.5">
                              {formatShortDate(v.fromavailabilityDate)} –{" "}
                              {formatShortDate(v.toavailabilityDate)}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 shrink-0 [&>*]:justify-center">
                          <button
                            type="button"
                            onClick={() => setCalendarTarget(v)}
                            className="min-h-[40px] px-3.5 border border-[#0F3D2E] text-[#0F3D2E] rounded-[10px] text-sm font-semibold"
                          >
                            Calendar
                          </button>
                          <Link
                            href={`/editvehicle/${v._id}`}
                            className="min-h-[40px] px-3.5 bg-[#0F3D2E] text-white hover:bg-[#0B2E22] rounded-[10px] text-sm font-semibold inline-flex items-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === v._id}
                            onClick={() => toggleAvailability(v)}
                            className="min-h-[40px] px-3.5 border border-[#C3CEDB] text-[#14171A] hover:bg-[#EAF0F7] rounded-[10px] text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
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
                            className="min-h-[40px] px-3.5 bg-[#C2412D] hover:bg-[#A63523] text-white rounded-[10px] text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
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
            )}
      </DashboardShell>

      <OwnerCalendar
        open={Boolean(calendarTarget)}
        vehicleId={calendarTarget?._id || ""}
        vehicleName={calendarTarget?.name || ""}
        onClose={() => setCalendarTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={
          "Delete this vehicle?"
        }
        description={
          `Permanently delete ${deleteTarget?.vehicle.name || "this vehicle"}? Past bookings are kept in your history.`
        }
        confirmLabel="Delete"
        danger
        loading={Boolean(busyId)}
        onConfirm={() => confirmDeleteVehicle()}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
