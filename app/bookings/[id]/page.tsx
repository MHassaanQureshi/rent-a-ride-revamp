import { toPublicVehicle } from "@/lib/publicVehicle";
import Link from "next/link";
import Vehicle from "@/models/vehicle";
import { blockingBookingFilter } from "@/lib/bookingRules";
import bookings from "@/models/booking";
import User from "@/models/user";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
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

function StateCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="min-h-[80vh] bg-white text-[#14171A] pt-24 pb-20 px-4 flex items-center justify-center">
      <div className="max-w-md w-full bg-[#F6F5F2] border border-[#E5E7EB] rounded-[28px] p-10 text-center">
        <h1 className="showroom-h3 text-[#14171A] mb-2">{title}</h1>
        <p className="text-sm text-[#64748B] mb-6">{body}</p>
        <Link
          href="/listing"
          className="min-h-[46px] px-6 bg-[#0F3D2E] text-white rounded-full text-sm font-semibold inline-flex items-center"
        >
          Back to Vehicles
        </Link>
      </div>
    </div>
  );
}

export default async function BookingsDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return (
      <StateCard
        title="Vehicle not found"
        body="The booking link may be invalid or the vehicle was removed."
      />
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
      vehicleData = JSON.parse(JSON.stringify(toPublicVehicle(vehicle))) as VehicleDoc;
      const [provider, activeBookings] = await Promise.all([
        User.findById(vehicle.provider_id).select("name").lean<{ name?: string } | null>(),
        bookings
          .find({
            Vehicle_id: id,
            ...blockingBookingFilter(),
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
      <StateCard
        title="Unable to load booking page"
        body="The database could not be reached. Please try again later."
      />
    );
  }

  if (!vehicleData) {
    return (
      <StateCard
        title="Vehicle not found"
        body="This vehicle may have been removed by its provider."
      />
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
