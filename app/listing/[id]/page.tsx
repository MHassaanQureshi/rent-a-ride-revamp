import { toPublicVehicle } from "@/lib/publicVehicle";
import Link from "next/link";
import CarCard from "@/app/components/CarCard";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import { blockingBookingFilter } from "@/lib/bookingRules";
import bookings from "@/models/booking";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

interface VehicleDoc {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description: string;
  price: number;
  image: string[];
  city?: string;
  Vehicletype?: string;
  fromavailabilityDate: string;
  toavailabilityDate: string;
  availability: string;
  provider_id: string;
  docVerificationStatus?: string;
  cancellationPolicy?: "flexible" | "moderate" | "strict";
  featured?: boolean;
  isSuspended?: boolean;
  suspendedReason?: string;
  registrationDocs?: any[];
}

function StateCard({
  kicker,
  title,
  body,
}: {
  kicker: string;
  title: string;
  body: string;
}) {
  return (
    <div className="min-h-[78vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 text-center">
        <p className="showroom-kicker mb-2">{kicker}</p>
        <h1 className="showroom-h3 text-[#14171A] mb-2">{title}</h1>
        <p className="text-sm text-[#64748B] mb-6">{body}</p>
        <Link
          href="/listing"
          className="min-h-[46px] px-6 bg-[#0F3D2E] hover:bg-[#0B2E22] text-white rounded-full text-sm font-semibold inline-flex items-center justify-center transition-colors"
        >
          Back to Vehicles
        </Link>
      </div>
    </div>
  );
}

export default async function VehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return (
      <StateCard
        kicker="Vehicles"
        title="Vehicle not found"
        body="The vehicle link may be invalid or no longer listed."
      />
    );
  }

  let car: VehicleDoc | null = null;
  let providerName = "Unknown";
  let providerVerificationStatus = "unverified";
  let bookedRanges: { startDate: string; endDate: string }[] = [];
  let dbFailed = false;

  try {
    await connectDataBase();
    const vehicle = await Vehicle.findById(id).lean<VehicleDoc | null>();
    if (vehicle) {
      car = JSON.parse(JSON.stringify(toPublicVehicle(vehicle))) as VehicleDoc;
      const [provider, activeBookings] = await Promise.all([
        User.findById(vehicle.provider_id).select("name verificationStatus verificationDocs suspended").lean<{ name?: string; verificationStatus?: string; verificationDocs?: any; suspended?: boolean } | null>(),
        bookings
          .find({
            Vehicle_id: id,
            ...blockingBookingFilter(),
          })
          .select("startDate endDate")
          .lean(),
      ]);
      providerName = provider?.name || "Unknown";
      providerVerificationStatus = provider?.verificationStatus || "unverified";
      if (
        vehicle.isSuspended ||
        getVehicleExpiredDocuments(vehicle).length ||
        provider?.suspended ||
        getProviderExpiredDocuments(provider).length
      ) {
        car = null;
      }
      bookedRanges = activeBookings.map((b) => ({
        startDate: new Date(b.startDate).toISOString(),
        endDate: new Date(b.endDate).toISOString(),
      }));
    }
  } catch (err) {
    console.error("Vehicle detail DB error:", err);
    dbFailed = true;
  }

  if (dbFailed) {
    return (
      <StateCard
        kicker="Service unavailable"
        title="Unable to load vehicle right now"
        body="The database could not be reached. Please try again later."
      />
    );
  }

  if (!car) {
    return (
      <StateCard
        kicker="Vehicles"
        title="Vehicle not found"
        body="This vehicle may have been removed by its provider."
      />
    );
  }

  return (
    <CarCard
      vehicle={car}
      providername={providerName}
      providerVerificationStatus={providerVerificationStatus}
      bookedRanges={bookedRanges}
    />
  );
}
