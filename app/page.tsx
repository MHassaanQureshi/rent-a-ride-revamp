import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectDataBase } from "@/lib/db";
import Vehicle from "@/models/vehicle";
import HeroShowcase, { FeaturedVehicle } from "./components/motion/HeroShowcase";
import HomeSections, { HomeVehicle } from "./components/HomeSections";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getServerSession(authOptions);
  let vehicles: HomeVehicle[] = [];

  try {
    await connectDataBase();
    const docs = await Vehicle.find({ availability: { $ne: "No" } })
      .sort({ createdAt: -1 })
      .select("name model fuel_type Vehicletype city price image")
      .lean<Array<{
        _id: { toString(): string };
        name: string;
        model: string;
        fuel_type: string;
        Vehicletype: string;
        city?: string;
        price: number;
        image?: string[];
      }>>();

    vehicles = docs.slice(0, 18).map((vehicle) => ({
      _id: vehicle._id.toString(),
      name: vehicle.name,
      model: vehicle.model,
      fuel_type: vehicle.fuel_type,
      Vehicletype: vehicle.Vehicletype,
      city: vehicle.city || "",
      price: Number(vehicle.price || 0),
      image: Array.isArray(vehicle.image) ? vehicle.image : [],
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
