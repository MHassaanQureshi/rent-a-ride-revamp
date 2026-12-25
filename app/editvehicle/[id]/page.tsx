import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/authz";
import { PROVIDER_TERMS } from "@/lib/marketplaceConfig";
import EditVehicle from "@/app/components/EditVehicle";
import { connectDataBase } from "@/lib/db";
import { isValidObjectId } from "@/lib/api";
import Vehicle from "@/models/vehicle";
import User from "@/models/user";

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
  Vehicletype: string;
}

export default async function EditVehiclePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sessionUser = await getSessionUser();
  const session = sessionUser ? { user: sessionUser } : null;

  if (!session?.user?.id) {
    redirect(`/auth/login?callbackUrl=${encodeURIComponent(`/editvehicle/${id}`)}`);
  }

  await connectDataBase();
  if (session.user.role === "provider") {
    const provider = await User.findById(session.user.id)
      .select("providerApprovalStatus")
      .lean<{ providerApprovalStatus?: "pending" | "approved" | "rejected" | "unapproved" } | null>();
    if (provider?.providerApprovalStatus && provider.providerApprovalStatus !== "approved") {
      redirect("/profile");
    }
  }

  if (!isValidObjectId(id)) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
          <Link href="/dashboard/provider" className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  let car: VehicleDoc | null = null;
  let dbFailed = false;

  try {
    await connectDataBase();
    const vehicle = await Vehicle.findById(id).lean<VehicleDoc | null>();
    if (vehicle) car = JSON.parse(JSON.stringify(vehicle)) as VehicleDoc;
  } catch (err) {
    console.error("Edit vehicle DB error:", err);
    dbFailed = true;
  }

  if (dbFailed) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">Unable to load vehicle right now</h1>
          <Link href="/dashboard/provider" className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!car) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <h1 className="poster-h3 mb-3">Vehicle not found</h1>
          <Link href="/dashboard/provider" className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (car.provider_id !== session.user.id) {
    return (
      <div className="min-h-[80vh] bg-[#0D0F12] text-[#F4F1EA] pt-28 pb-20 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-[#161A1F] border border-[#2C323A] rounded-[6px] p-10 text-center">
          <p className="poster-kicker text-[#C2412D] mb-2">Forbidden</p>
          <h1 className="poster-h3 mb-3">You can only edit your own vehicles</h1>
          <Link href="/dashboard/provider" className="min-h-[44px] px-6 bg-[#F5C518] text-[#0D0F12] rounded-[6px] text-sm font-bold inline-flex items-center">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return <EditVehicle vehicle={car} terms={PROVIDER_TERMS} />;
}
