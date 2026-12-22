import Link from "next/link";
import CarCard from "@/app/components/CarCard";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";
import User from "@/models/user";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";

interface VehicleDoc {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description: string;
  price: number;
  image: string[];
  Vehicletype?: string;
  fromavailabilityDate: string;
  toavailabilityDate: string;
  availability: string;
  bookedfromDate?: string;
  bookedtillDate?: string;
  provider_id: string;
}

export default async function VehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#F5C518] mb-2">Vehicles</p>
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
          <p className="text-sm text-[#A7ADB6] mb-6">
            The vehicle link may be invalid or no longer listed.
          </p>
          <Link
            href="/listing"
            className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center"
          >
            Back to Vehicles
          </Link>
        </div>
      </div>
    );
  }

  let car: VehicleDoc | null = null;
  let providerName = "Unknown";
  let bookedRanges: { startDate: string; endDate: string }[] = [];
  let dbFailed = false;

  try {
    await connectDataBase();
    const vehicle = await Vehicle.findById(id).lean<VehicleDoc | null>();
    if (vehicle) {
      car = JSON.parse(JSON.stringify(vehicle)) as VehicleDoc;
      const [provider, activeBookings] = await Promise.all([
        User.findById(vehicle.provider_id).select("name").lean<{ name?: string } | null>(),
        bookings
          .find({
            Vehicle_id: id,
            Delivery_status: { $nin: NON_BLOCKING_STATUSES },
          })
          .select("startDate endDate")
          .lean(),
      ]);
      providerName = provider?.name || "Unknown";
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
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#C2412D] mb-2">Service unavailable</p>
          <h1 className="poster-h3 mb-3">Unable to load vehicle right now</h1>
          <p className="text-sm text-[#A7ADB6] mb-6">
            The database could not be reached. Please try again later.
          </p>
          <Link
            href="/listing"
            className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center"
          >
            Back to Vehicles
          </Link>
        </div>
      </div>
    );
  }

  if (!car) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#F5C518] mb-2">Vehicles</p>
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
          <p className="text-sm text-[#A7ADB6] mb-6">
            This vehicle may have been removed by its provider.
          </p>
          <Link
            href="/listing"
            className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center"
          >
            Back to Vehicles
          </Link>
        </div>
      </div>
    );
  }

  return (
    <CarCard
      vehicle={car}
      providername={providerName}
      bookedRanges={bookedRanges}
    />
  );
}
