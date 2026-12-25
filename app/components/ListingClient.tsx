"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Car, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import ScrollReveal from "./motion/ScrollReveal";
import BottomSheet from "./motion/BottomSheet";
import VehicleCard, { VehicleCardData } from "./VehicleCard";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";
import CurrencySelector from "./CurrencySelector";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];
const CITIES = ["all", "Karachi", "Lahore", "Islamabad"] as const;

export default function ListingClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();
  const { error: toastError } = useToast();
  const { currency, meta, toBase } = useCurrency();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<VehicleCardData[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);

  const [selectedVehicleType, setSelectedVehicleType] = useState(
    searchParams.get("vehicletype") || "all"
  );
  const [selectedFuelType, setSelectedFuelType] = useState(
    searchParams.get("fueltype") || "all"
  );
  const [selectedCity, setSelectedCity] = useState(
    searchParams.get("city") || "all"
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "newest");
  const [minPrice, setMinPrice] = useState(searchParams.get("minprice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxprice") || "");
  const [fromDate, setFromDate] = useState(searchParams.get("from") || "");
  const [toDate, setToDate] = useState(searchParams.get("to") || "");
  const [driveMode, setDriveMode] = useState(searchParams.get("driveMode") || "any");

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedVehicleType !== "all") count += 1;
    if (selectedFuelType !== "all") count += 1;
    if (selectedCity !== "all") count += 1;
    if (searchQuery.trim()) count += 1;
    if (minPrice.trim()) count += 1;
    if (maxPrice.trim()) count += 1;
    if (fromDate || toDate) count += 1;
    if (sortBy !== "newest") count += 1;
    if (driveMode !== "any") count += 1;
    return count;
  }, [selectedVehicleType, selectedFuelType, selectedCity, searchQuery, minPrice, maxPrice, fromDate, toDate, sortBy]);

  const buildParams = useCallback(() => {
    const params = new URLSearchParams();
    if (selectedVehicleType !== "all") params.set("vehicletype", selectedVehicleType);
    if (selectedFuelType !== "all") params.set("fueltype", selectedFuelType);
    if (selectedCity !== "all") params.set("city", selectedCity);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (sortBy !== "newest") params.set("sort", sortBy);
    if (minPrice.trim()) {
      const minBase = toBase(Number(minPrice));
      if (Number.isFinite(minBase) && minBase >= 0) {
        params.set("minprice", String(Math.floor(minBase)));
      }
    }
    if (maxPrice.trim()) {
      const maxBase = toBase(Number(maxPrice));
      if (Number.isFinite(maxBase) && maxBase >= 0) {
        params.set("maxprice", String(Math.ceil(maxBase)));
      }
    }
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    if (driveMode !== "any") params.set("driveMode", driveMode);
    return params;
  }, [selectedVehicleType, selectedFuelType, selectedCity, searchQuery, sortBy, minPrice, maxPrice, fromDate, toDate, driveMode, toBase]);

  const fetchVehicles = useCallback(
    async (params: URLSearchParams) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const qs = params.toString();
        const res = await fetch(qs ? `/api/vehicles?${qs}` : "/api/vehicles");
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          setErrorMsg(
            data?.error?.message ||
              data?.message ||
              "Failed to load Vehicles. Please try again later."
          );
          setVehicles([]);
          return;
        }
        setVehicles(Array.isArray(data) ? data : []);
      } catch {
        setErrorMsg("Failed to load Vehicles. Please try again later.");
        toastError("Failed to load Vehicles. Please try again later.");
        setVehicles([]);
      } finally {
        setLoading(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    const params = buildParams();
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    const timer = setTimeout(() => {
      fetchVehicles(params);
    }, 120);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVehicleType, selectedFuelType, selectedCity, searchQuery, sortBy, minPrice, maxPrice, fromDate, toDate, driveMode]);

  const clearFilters = () => {
    setSelectedVehicleType("all");
    setSelectedFuelType("all");
    setSelectedCity("all");
    setSearchQuery("");
    setSortBy("newest");
    setMinPrice("");
    setMaxPrice("");
    setFromDate("");
    setToDate("");
    setDriveMode("any");
  };

  const chipBtn = (label: string, active: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-4 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 border transition-colors ${
        active
          ? "bg-[#0F3D2E] text-white border-[#0F3D2E]"
          : "bg-[#F6F5F2] text-[#14171A] border-[#E5E7EB] hover:border-[#0F3D2E] hover:text-[#0F3D2E]"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full min-h-screen bg-white text-[#14171A]">
      {/* Header Band */}
      <section className="pt-20 md:pt-28 pb-5 md:pb-8 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal>
            <p className="showroom-kicker mb-2">Vehicles</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="showroom-h1 text-[#14171A]">Explore Our Fleet</h1>
          </ScrollReveal>
          <ScrollReveal delay={0.06}>
            <p className="mt-2 text-base text-[#64748B] max-w-2xl">
              Find the perfect vehicle for your journey from our diverse collection
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Sticky Search + Swipeable Filter Pills */}
      <div className="sticky top-14 md:top-[72px] z-30 frosted-bar border-b border-[#E5E7EB]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-3 space-y-2.5">
          {/* Search Row + Filter Sheet Trigger (Mobile) */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by car name or city"
                aria-label="Search by car name or city"
                className="w-full h-[48px] md:h-[44px] pl-11 pr-4 rounded-full bg-[#F6F5F2] border border-[#E5E7EB] focus:border-[#0F3D2E] focus:ring-2 focus:ring-[#0F3D2E]/15 text-sm text-[#14171A] outline-none"
              />
            </div>

            {/* Mobile Filter Button */}
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              aria-label="Open filters"
              className="md:hidden h-[48px] px-4 rounded-full bg-[#0F3D2E] text-white text-sm font-semibold flex items-center gap-1.5 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="w-5 h-5 rounded-full bg-white text-[#0F3D2E] text-[11px] font-bold flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Desktop Sort & Currency */}
            <div className="hidden md:flex items-center gap-2.5 ml-auto">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort vehicles"
                className="h-[42px] px-4 rounded-full border border-[#E5E7EB] bg-white text-sm font-semibold text-[#14171A] outline-none focus:border-[#0F3D2E]"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
              <CurrencySelector variant="light" />
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="h-[42px] px-4 rounded-full border border-[#E5E7EB] hover:bg-[#F6F5F2] text-[#14171A] text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Swipeable Pill Row */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {chipBtn("All", selectedVehicleType === "all", () => setSelectedVehicleType("all"))}
            {chipBtn("Car", selectedVehicleType === "car", () => setSelectedVehicleType("car"))}
            {chipBtn("Bike", selectedVehicleType === "bike", () => setSelectedVehicleType("bike"))}
            {chipBtn("Pickup", selectedVehicleType === "pickup", () => setSelectedVehicleType("pickup"))}

            <span aria-hidden="true" className="h-5 w-[1px] bg-[#E5E7EB] shrink-0 mx-1" />

            {CITIES.filter((c) => c !== "all").map((c) =>
              chipBtn(c, selectedCity === c, () =>
                setSelectedCity((prev) => (prev === c ? "all" : c))
              )
            )}

            <span aria-hidden="true" className="h-5 w-[1px] bg-[#E5E7EB] shrink-0 mx-1" />

            {chipBtn("Petrol", selectedFuelType === "petrol", () =>
              setSelectedFuelType((prev) => (prev === "petrol" ? "all" : "petrol"))
            )}
            {chipBtn("Diesel", selectedFuelType === "diesel", () =>
              setSelectedFuelType((prev) => (prev === "diesel" ? "all" : "diesel"))
            )}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="md:hidden min-h-[40px] px-4 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid (1-col Mobile, 2-col Tablet, 3-col Desktop) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 md:py-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-[#F6F5F2] rounded-[24px] overflow-hidden border border-[#E5E7EB] animate-pulse"
              >
                <div className="aspect-[16/10] bg-[#E5E7EB]/60" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-[#E5E7EB] rounded-full" />
                  <div className="h-6 w-3/4 bg-[#E5E7EB] rounded-full" />
                  <div className="h-9 w-36 bg-[#E5E7EB] rounded-full mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 sm:p-14 text-center max-w-xl mx-auto">
            <p className="showroom-kicker text-[#DC2626] mb-2">Unable to load fleet</p>
            <h2 className="showroom-h3 text-[#14171A] mb-5">{errorMsg}</h2>
            <button
              type="button"
              onClick={() => fetchVehicles(buildParams())}
              className="min-h-[48px] px-7 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 sm:p-14 text-center max-w-xl mx-auto">
            <Car className="w-10 h-10 text-[#0F3D2E] mx-auto mb-3" />
            <h2 className="showroom-h3 text-[#14171A] mb-2">No vehicles found</h2>
            <p className="text-base text-[#64748B] mb-6">Try adjusting your filters</p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[46px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full font-semibold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <X className="w-4 h-4" />
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {vehicles.map((item) => (
                <motion.div
                  key={item._id}
                  layout={!prefersReduced}
                  initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  <VehicleCard vehicle={item} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Mobile Filter Bottom Sheet */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        kicker="Refine Fleet"
        title="Filters"
      >
        <div className="space-y-5">
          <div>
            <p className="showroom-kicker mb-2.5">Vehicle Type</p>
            <div className="flex flex-wrap gap-2">
              {chipBtn("All", selectedVehicleType === "all", () => setSelectedVehicleType("all"))}
              {chipBtn("Car", selectedVehicleType === "car", () => setSelectedVehicleType("car"))}
              {chipBtn("Bike", selectedVehicleType === "bike", () => setSelectedVehicleType("bike"))}
              {chipBtn("Pickup", selectedVehicleType === "pickup", () => setSelectedVehicleType("pickup"))}
            </div>
          </div>

          <div>
            <p className="showroom-kicker mb-2.5">City</p>
            <div className="flex flex-wrap gap-2">
              {chipBtn("All cities", selectedCity === "all", () => setSelectedCity("all"))}
              {CITIES.filter((c) => c !== "all").map((c) =>
                chipBtn(c, selectedCity === c, () => setSelectedCity(c))
              )}
            </div>
          </div>

          <div>
            <p className="showroom-kicker mb-2.5">Drive Mode</p>
            <div className="flex flex-wrap gap-2">
              {chipBtn("Any", driveMode === "any", () => setDriveMode("any"))}
              {chipBtn("Self-Drive", driveMode === "self_drive", () => setDriveMode("self_drive"))}
              {chipBtn("With Driver", driveMode === "with_driver", () => setDriveMode("with_driver"))}
            </div>
          </div>

          <div>
            <p className="showroom-kicker mb-2.5">Fuel Type</p>
            <div className="flex flex-wrap gap-2">
              {chipBtn("All", selectedFuelType === "all", () => setSelectedFuelType("all"))}
              {chipBtn("Petrol", selectedFuelType === "petrol", () => setSelectedFuelType("petrol"))}
              {chipBtn("Diesel", selectedFuelType === "diesel", () => setSelectedFuelType("diesel"))}
            </div>
          </div>

          <div>
            <p className="showroom-kicker mb-2">Sort</p>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full h-[50px] px-4 rounded-[14px] border border-[#E5E7EB] bg-white text-sm font-medium"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="showroom-kicker mb-1.5">Min ({meta.symbol})</p>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={currency}
                className="w-full h-[50px] px-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm"
              />
            </div>
            <div>
              <p className="showroom-kicker mb-1.5">Max ({meta.symbol})</p>
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={currency}
                className="w-full h-[50px] px-3.5 rounded-[14px] border border-[#E5E7EB] bg-white text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="showroom-kicker mb-1.5">From</p>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full h-[50px] px-3 rounded-[14px] border border-[#E5E7EB] bg-white text-sm"
              />
            </div>
            <div>
              <p className="showroom-kicker mb-1.5">To</p>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full h-[50px] px-3 rounded-[14px] border border-[#E5E7EB] bg-white text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="showroom-kicker">Currency</p>
            <CurrencySelector variant="light" />
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex gap-3">
            <button
              type="button"
              onClick={clearFilters}
              className="flex-1 min-h-[48px] rounded-full border border-[#E5E7EB] text-sm font-semibold"
            >
              Clear Filters
            </button>
            <button
              type="button"
              onClick={() => setSheetOpen(false)}
              className="flex-1 min-h-[48px] rounded-full bg-[#0F3D2E] text-white text-sm font-semibold"
            >
              Show vehicles
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
