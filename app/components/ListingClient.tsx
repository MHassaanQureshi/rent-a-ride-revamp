"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  Bike,
  Car,
  Filter,
  Fuel,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import ScrollReveal from "./motion/ScrollReveal";
import { useToast } from "./ToastProvider";
import { useCurrency } from "./CurrencyProvider";
import CurrencySelector from "./CurrencySelector";

interface VehicleItem {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description: string;
  price: number | string;
  image: string[];
  availability?: string;
  fromavailabilityDate: string;
  toavailabilityDate: string;
  provider_id: string;
  Vehicletype: string;
}

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function ListingClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();
  const { error: toastError } = useToast();
  const { currency, meta, toUsd } = useCurrency();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Sync initial filter state from URL query params
  const [selectedVehicleType, setSelectedVehicleType] = useState(
    searchParams.get("vehicletype") || "all"
  );
  const [selectedFuelType, setSelectedFuelType] = useState(
    searchParams.get("fueltype") || "all"
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "newest");
  const [minPrice, setMinPrice] = useState(searchParams.get("minprice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxprice") || "");
  const [fromDate, setFromDate] = useState(searchParams.get("from") || "");
  const [toDate, setToDate] = useState(searchParams.get("to") || "");

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedVehicleType !== "all") count += 1;
    if (selectedFuelType !== "all") count += 1;
    if (searchQuery.trim()) count += 1;
    if (minPrice.trim()) count += 1;
    if (maxPrice.trim()) count += 1;
    if (fromDate || toDate) count += 1;
    if (sortBy !== "newest") count += 1;
    return count;
  }, [selectedVehicleType, selectedFuelType, searchQuery, minPrice, maxPrice, fromDate, toDate, sortBy]);

  const buildParams = useCallback(
    (overrides?: Partial<Record<string, string>>) => {
      const state = {
        vehicletype: selectedVehicleType,
        fueltype: selectedFuelType,
        q: searchQuery.trim(),
        sort: sortBy,
        minprice: minPrice.trim(),
        maxprice: maxPrice.trim(),
        from: fromDate,
        to: toDate,
        ...overrides,
      };
      const params = new URLSearchParams();
      if (state.vehicletype && state.vehicletype !== "all") params.set("vehicletype", state.vehicletype);
      if (state.fueltype && state.fueltype !== "all") params.set("fueltype", state.fueltype);
      if (state.q) params.set("q", state.q);
      if (state.sort && state.sort !== "newest") params.set("sort", state.sort);
      if (state.minprice) {
        const minUsd = toUsd(Number(state.minprice));
        if (Number.isFinite(minUsd) && minUsd >= 0) params.set("minprice", String(Math.floor(minUsd)));
      }
      if (state.maxprice) {
        const maxUsd = toUsd(Number(state.maxprice));
        if (Number.isFinite(maxUsd) && maxUsd >= 0) params.set("maxprice", String(Math.ceil(maxUsd)));
      }
      if (state.from) params.set("from", state.from);
      if (state.to) params.set("to", state.to);
      return params;
    },
    [selectedVehicleType, selectedFuelType, searchQuery, sortBy, minPrice, maxPrice, fromDate, toDate, toUsd]
  );

  const fetchVehicles = useCallback(
    async (params: URLSearchParams) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const qs = params.toString();
        const url = qs ? `/api/vehicles?${qs}` : "/api/vehicles";
        const res = await fetch(url, { method: "GET" });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          const msg =
            data?.error?.message ||
            data?.message ||
            "Failed to load Vehicles. Please try again later.";
          setErrorMsg(msg);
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
  }, [selectedVehicleType, selectedFuelType, searchQuery, sortBy, minPrice, maxPrice, fromDate, toDate]);

  useEffect(() => {
    if (sheetOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  const clearFilters = () => {
    setSelectedVehicleType("all");
    setSelectedFuelType("all");
    setSearchQuery("");
    setSortBy("newest");
    setMinPrice("");
    setMaxPrice("");
    setFromDate("");
    setToDate("");
  };

  const renderToggle = (
    label: string,
    active: boolean,
    onClick: () => void,
    icon?: React.ReactNode
  ) => (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-[40px] px-3.5 py-2 rounded-[4px] text-sm font-semibold flex items-center gap-1.5 border transition-colors whitespace-nowrap ${
        active
          ? "bg-[#F5C518] text-[#0D0F12] border-[#F5C518]"
          : "bg-white text-[#111418] border-[#D8D2C4] hover:border-[#111418]"
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="w-full min-h-screen bg-[#F4F1EA] text-[#111418]">
      {/* Dark Poster Top Band */}
      <section className="bg-[#0D0F12] text-[#F4F1EA] pt-28 md:pt-32 pb-14 md:pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <ScrollReveal>
            <p className="poster-kicker text-[#F5C518] mb-3">Vehicles</p>
          </ScrollReveal>
          <ScrollReveal variant="mask">
            <h1 className="poster-h1 text-[#F4F1EA]">
              Explore Our <span className="text-[#F5C518]">Fleet</span>
            </h1>
          </ScrollReveal>
          <ScrollReveal delay={0.08}>
            <p className="mt-4 text-base sm:text-lg text-[#A7ADB6] max-w-2xl">
              Find the perfect vehicle for your journey from our diverse collection
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Sticky Ticket Filter Bar */}
      <div className="sticky top-16 sm:top-[72px] z-30 bg-[#F4F1EA]/95 backdrop-blur-sm border-b border-[#D8D2C4]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-3">
          {/* Mobile Bar */}
          <div className="flex md:hidden items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#5B616B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vehicle or model..."
                aria-label="Search vehicles"
                className="w-full min-h-[44px] pl-9 pr-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418]"
              />
            </div>
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="min-h-[44px] px-4 rounded-[4px] bg-[#0D0F12] text-[#F4F1EA] text-sm font-bold flex items-center gap-2 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#F5C518]" />
              Filters
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 text-[11px] rounded-[3px] bg-[#F5C518] text-[#0D0F12] font-bold">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Desktop Ticket Filter Bar */}
          <div className="hidden md:flex flex-wrap items-center gap-x-5 gap-y-3">
            <div className="flex items-center gap-2 pr-2 border-r border-dashed border-[#D8D2C4]">
              <Filter className="w-4 h-4 text-[#5B616B]" />
              <span className="poster-kicker text-[#5B616B]">Filters</span>
            </div>

            {/* Vehicle Type */}
            <div className="flex items-center gap-1.5">
              {renderToggle("All", selectedVehicleType === "all", () =>
                setSelectedVehicleType("all")
              )}
              {renderToggle(
                "Car",
                selectedVehicleType === "car",
                () => setSelectedVehicleType("car"),
                <Car className="w-3.5 h-3.5" />
              )}
              {renderToggle(
                "Bike",
                selectedVehicleType === "bike",
                () => setSelectedVehicleType("bike"),
                <Bike className="w-3.5 h-3.5" />
              )}
              {renderToggle(
                "Pickup",
                selectedVehicleType === "pickup",
                () => setSelectedVehicleType("pickup"),
                <Truck className="w-3.5 h-3.5" />
              )}
            </div>

            <span className="h-6 w-[1px] border-l border-dashed border-[#D8D2C4]" />

            {/* Fuel Type */}
            <div className="flex items-center gap-1.5">
              {renderToggle("All", selectedFuelType === "all", () =>
                setSelectedFuelType("all")
              )}
              {renderToggle(
                "Petrol",
                selectedFuelType === "petrol",
                () => setSelectedFuelType("petrol"),
                <Fuel className="w-3.5 h-3.5" />
              )}
              {renderToggle(
                "Diesel",
                selectedFuelType === "diesel",
                () => setSelectedFuelType("diesel"),
                <Fuel className="w-3.5 h-3.5" />
              )}
            </div>

            {/* Search & Sort pushed right */}
            <div className="flex items-center gap-2 ml-auto">
              <div className="relative">
                <Search className="w-4 h-4 text-[#5B616B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or model"
                  aria-label="Search vehicles"
                  className="w-48 lg:w-56 min-h-[40px] pl-9 pr-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm text-[#111418]"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort vehicles"
                className="min-h-[40px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm font-medium text-[#111418]"
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[40px] px-3.5 rounded-[4px] bg-[#0D0F12] text-[#F4F1EA] hover:bg-[#2A2F36] text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear Filters
                </button>
              )}
            </div>

            {/* Secondary Row: Price range & Dates */}
            <div className="w-full pt-2 border-t border-dashed border-[#D8D2C4] flex flex-wrap items-center gap-3 text-xs">
              <span className="poster-kicker text-[#5B616B]">Refine</span>
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder={`Min price (${meta.symbol})`}
                aria-label={`Minimum daily price in ${currency}`}
                className="w-36 min-h-[34px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-xs text-[#111418]"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder={`Max price (${meta.symbol})`}
                aria-label={`Maximum daily price in ${currency}`}
                className="w-36 min-h-[34px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-xs text-[#111418]"
              />
              <span className="text-[#5B616B] ml-2">Dates:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="Available from date"
                className="min-h-[34px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-xs text-[#111418]"
              />
              <span className="text-[#5B616B]">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="Available until date"
                className="min-h-[34px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-xs text-[#111418]"
              />
              <CurrencySelector variant="light" className="ml-auto" />
            </div>
          </div>
        </div>
      </div>

      {/* Results Area */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-14">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
            {[7, 5, 5, 7].map((span, idx) => (
              <div
                key={idx}
                className={`lg:col-span-${span} bg-white border border-[#D8D2C4] rounded-[6px] overflow-hidden animate-pulse`}
              >
                <div className="h-64 bg-[#E9E4D8]" />
                <div className="p-6 space-y-3">
                  <div className="h-6 w-2/3 bg-[#E9E4D8] rounded" />
                  <div className="h-4 w-1/3 bg-[#E9E4D8] rounded" />
                  <div className="h-10 w-full bg-[#E9E4D8] rounded mt-4" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMsg ? (
          <div className="bg-[#0D0F12] text-[#F4F1EA] border border-[#2C323A] rounded-[6px] p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <p className="poster-kicker text-[#C2412D] mb-2">Unable to load fleet</p>
            <h2 className="poster-h3 text-[#F4F1EA] mb-3">{errorMsg}</h2>
            <div className="road-dash-h text-[#2C323A] my-6" />
            <button
              type="button"
              onClick={() => fetchVehicles(buildParams())}
              className="min-h-[46px] px-6 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Try again
            </button>
          </div>
        ) : vehicles.length === 0 ? (
          <div className="bg-[#0D0F12] text-[#F4F1EA] border border-[#2C323A] rounded-[6px] p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <Car className="w-10 h-10 text-[#F5C518] mx-auto mb-4" />
            <h2 className="poster-h3 text-[#F4F1EA] mb-2">No vehicles found</h2>
            <p className="text-base text-[#A7ADB6] mb-6">Try adjusting your filters</p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[44px] px-6 bg-[#F5C518] hover:bg-[#FFD84A] text-[#0D0F12] rounded-[6px] font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <X className="w-4 h-4" />
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
            <AnimatePresence mode="popLayout">
              {vehicles.map((item, idx) => {
                // Alternating staggered editorial 12-column spans: 7, 5, 5, 7...
                const rowPair = Math.floor(idx / 2) % 2;
                const isFirstInPair = idx % 2 === 0;
                const desktopSpan =
                  rowPair === 0
                    ? isFirstInPair
                      ? "lg:col-span-7"
                      : "lg:col-span-5"
                    : isFirstInPair
                    ? "lg:col-span-5"
                    : "lg:col-span-7";

                return (
                  <motion.div
                    key={item._id}
                    layout={!prefersReduced}
                    initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.35, ease: EASE }}
                    className={desktopSpan}
                  >
                    <VehicleEditorialCard vehicle={item} wide={desktopSpan === "lg:col-span-7"} />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Mobile Filter Bottom Sheet */}
      <AnimatePresence>
        {sheetOpen && (
          <div className="fixed inset-0 z-[80] md:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSheetOpen(false)}
              className="absolute inset-0 bg-[#0D0F12]/70"
            />
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { y: "100%" }}
              animate={prefersReduced ? { opacity: 1 } : { y: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { y: "100%" }}
              transition={{ duration: 0.28, ease: EASE }}
              className="absolute bottom-0 left-0 right-0 max-h-[88vh] overflow-y-auto bg-[#F4F1EA] text-[#111418] rounded-t-[10px] border-t border-[#D8D2C4] p-5 space-y-6"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#D8D2C4]">
                <h2 className="poster-h3">Filters</h2>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close filters"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <p className="poster-kicker text-[#5B616B] mb-2.5">Vehicle Type</p>
                <div className="grid grid-cols-2 gap-2">
                  {renderToggle("All", selectedVehicleType === "all", () =>
                    setSelectedVehicleType("all")
                  )}
                  {renderToggle("Car", selectedVehicleType === "car", () =>
                    setSelectedVehicleType("car")
                  )}
                  {renderToggle("Bike", selectedVehicleType === "bike", () =>
                    setSelectedVehicleType("bike")
                  )}
                  {renderToggle("Pickup", selectedVehicleType === "pickup", () =>
                    setSelectedVehicleType("pickup")
                  )}
                </div>
              </div>

              <div>
                <p className="poster-kicker text-[#5B616B] mb-2.5">Fuel Type</p>
                <div className="grid grid-cols-3 gap-2">
                  {renderToggle("All", selectedFuelType === "all", () =>
                    setSelectedFuelType("all")
                  )}
                  {renderToggle("Petrol", selectedFuelType === "petrol", () =>
                    setSelectedFuelType("petrol")
                  )}
                  {renderToggle("Diesel", selectedFuelType === "diesel", () =>
                    setSelectedFuelType("diesel")
                  )}
                </div>
              </div>

              <div>
                <p className="poster-kicker text-[#5B616B] mb-2.5">Sort</p>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm"
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="poster-kicker text-[#5B616B] mb-1.5">Min Price ({meta.symbol})</p>
                  <input
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm"
                  />
                </div>
                <div>
                  <p className="poster-kicker text-[#5B616B] mb-1.5">Max Price ({meta.symbol})</p>
                  <input
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-[4px] border border-[#D8D2C4] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <p className="poster-kicker text-[#5B616B]">Region / Currency</p>
                <CurrencySelector variant="light" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="poster-kicker text-[#5B616B] mb-1.5">From</p>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-sm"
                  />
                </div>
                <div>
                  <p className="poster-kicker text-[#5B616B] mb-1.5">To</p>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 rounded-[4px] border border-[#D8D2C4] bg-white text-sm"
                  />
                </div>
              </div>

              <div className="ticket-divider pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex-1 min-h-[48px] rounded-[6px] border border-[#111418]/25 text-sm font-semibold"
                >
                  Clear Filters
                </button>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="flex-1 min-h-[48px] rounded-[6px] bg-[#F5C518] text-[#0D0F12] text-sm font-bold"
                >
                  Show vehicles
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function VehicleEditorialCard({ vehicle, wide }: { vehicle: VehicleItem; wide: boolean }) {
  const [imgErr, setImgErr] = useState(false);
  const { currency, formatPrice } = useCurrency();
  const firstImg = vehicle.image && vehicle.image.length > 0 ? vehicle.image[0] : "";
  const isPaused = vehicle.availability === "No";

  return (
    <Link
      href={`/listing/${vehicle._id}`}
      className="group flex flex-col h-full bg-white border border-[#D8D2C4] hover:border-[#0D0F12] rounded-[6px] overflow-hidden transition-colors"
    >
      <div className={`relative w-full ${wide ? "h-64 sm:h-80" : "h-64 sm:h-80"} bg-[#E9E4D8] overflow-hidden`}>
        {!imgErr && firstImg ? (
          <img
            src={firstImg}
            alt={vehicle.name}
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[#5B616B]">
            <Car className="w-12 h-12" />
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="px-2.5 py-1 bg-[#0D0F12] text-[#F4F1EA] poster-kicker rounded-[3px] capitalize">
            {vehicle.Vehicletype}
          </span>
          {isPaused && (
            <span className="px-2.5 py-1 bg-[#C2412D] text-[#F4F1EA] poster-kicker rounded-[3px]">
              Paused
            </span>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="poster-h3 text-[#111418] capitalize">{vehicle.name}</h2>
              <p className="text-sm text-[#5B616B] mt-1">
                Model: <span className="font-semibold text-[#111418]">{vehicle.model}</span>
                {" · "}
                <span className="capitalize">{vehicle.fuel_type}</span>
                {" · "}
                <span className="capitalize">{vehicle.color}</span>
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-2xl sm:text-3xl text-[#111418] leading-none">
                {formatPrice(vehicle.price, { compact: true })}
              </div>
              <div className="text-xs text-[#5B616B] mt-0.5">
                /day{currency !== "USD" ? ` · $${vehicle.price}` : ""}
              </div>
            </div>
          </div>
          {/* Yellow hover dash */}
          <div className="mt-4 h-[2px] w-10 bg-[#D8D2C4] group-hover:w-20 group-hover:bg-[#F5C518] transition-all duration-300" />
        </div>

        <div className="ticket-divider pt-4 flex items-center justify-between gap-3">
          <span className="w-full sm:w-auto min-h-[42px] px-5 bg-[#0D0F12] group-hover:bg-[#F5C518] text-[#F4F1EA] group-hover:text-[#0D0F12] rounded-[4px] text-sm font-bold flex items-center justify-center gap-1.5 transition-colors">
            View Details
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>
      </div>
    </Link>
  );
}
