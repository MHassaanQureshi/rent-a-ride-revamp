import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import HeroShowcase, { FeaturedVehicle } from "./components/motion/HeroShowcase";
import HomeSections, { HomeVehicle } from "./components/HomeSections";
import User from "@/models/user";
import { getProviderExpiredDocuments, getVehicleExpiredDocuments } from "@/lib/documentExpiry";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getServerSession(authOptions);
  let vehicles: HomeVehicle[] = [];

  try {
    await connectDataBase();
    const docs = await Vehicle.find({
      availability: { $ne: "No" },
      isSuspended: { $ne: true },
    })
      .sort({ featured: -1, createdAt: -1 })
      .select("name model fuel_type Vehicletype city price image docVerificationStatus provider_id registrationDocs isSuspended")
      .lean<Array<{
        _id: { toString(): string };
        name: string;
        model: string;
        fuel_type: string;
        Vehicletype: string;
        city?: string;
        price: number;
        image?: string[];
        docVerificationStatus?: string;
        provider_id: { toString(): string };
        registrationDocs?: any[];
        isSuspended?: boolean;
      }>>();

    const providerIds = Array.from(new Set(docs.map((vehicle) => vehicle.provider_id?.toString()).filter(Boolean)));
    const providers = providerIds.length
      ? await User.find({ _id: { $in: providerIds } }).select("verificationDocs suspended").lean<any>()
      : [];
    const providerMap = new Map<string, any>(providers.map((provider: any) => [provider._id.toString(), provider]));

    vehicles = docs
      .filter((vehicle) => {
        if (vehicle.isSuspended || getVehicleExpiredDocuments(vehicle).length) return false;
        const provider = providerMap.get(vehicle.provider_id?.toString());
        return !provider?.suspended && !getProviderExpiredDocuments(provider).length;
      })
      .slice(0, 18)
      .map((vehicle) => ({
      _id: vehicle._id.toString(),
      name: vehicle.name,
      model: vehicle.model,
      fuel_type: vehicle.fuel_type,
      Vehicletype: vehicle.Vehicletype,
      city: vehicle.city || "",
      price: Number(vehicle.price || 0),
      image: Array.isArray(vehicle.image) ? vehicle.image : [],
      docVerificationStatus: vehicle.docVerificationStatus || "unverified",
    }));
  } catch {
    vehicles = [];
  }

  const preferredNames = [
    "Toyota Fortuner Sigma 4",
    "Honda Civic RS Turbo",
    "Toyota Hilux Revo Rocco 2.8",
  ];
  const preferred = preferredNames
    .map((name) => vehicles.find((vehicle) => vehicle.name.toLowerCase().includes(name.toLowerCase())))
    .filter((vehicle): vehicle is HomeVehicle => Boolean(vehicle));
  const featured: FeaturedVehicle[] = [
    ...preferred,
    ...vehicles.filter((vehicle) => !preferred.some((item) => item._id === vehicle._id)),
  ].slice(0, 3).map((vehicle) => ({ ...vehicle, availability: "Yes" }));

  return (
    <div className="w-full overflow-x-clip bg-[#F6F5F2]">
      <HeroShowcase
        featuredVehicles={featured}
        isSignedIn={Boolean(session?.user)}
        agentEnabled={process.env.AI_AGENT_ENABLED !== "false"}
      />
      <div id="quick-guides">
        <HomeSections vehicles={vehicles} isSignedIn={Boolean(session?.user)} />
      </div>
    </div>
  );
}
