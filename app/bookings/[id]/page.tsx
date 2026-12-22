import Link from "next/link";
import Vehicle from "@/models/vehicle";
import bookings from "@/models/booking";
import User from "@/models/user";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
import { NON_BLOCKING_STATUSES } from "@/lib/constants";
import BookingClient from "../../components/BookingClient";

interface VehicleDoc {
  _id: string;
  name: string;
  model: string;
  fuel_type: string;
  color: string;
  description: string;
  price: number;
  image: string[];
  fromavailabilityDate: string;
  toavailabilityDate: string;
  availability: string;
  provider_id: string;
}

export default async function BookingsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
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

  let vehicleData: VehicleDoc | null = null;
  let providerName = "Unknown";
  let bookedRanges: { startDate: string; endDate: string }[] = [];
  let dbFailed = false;

  try {
    await connectDataBase();
    const vehicle = await Vehicle.findById(id).lean<VehicleDoc | null>();
    if (vehicle) {
      vehicleData = JSON.parse(JSON.stringify(vehicle)) as VehicleDoc;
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
    console.error("Booking page DB error:", err);
    dbFailed = true;
  }

  if (dbFailed) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#C2412D] mb-2">Service unavailable</p>
          <h1 className="poster-h3 mb-3">Unable to load booking page</h1>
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

  if (!vehicleData) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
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
    <BookingClient
      vehicle={vehicleData}
      providername={providerName}
      bookedRanges={bookedRanges}
    />
  );
}
