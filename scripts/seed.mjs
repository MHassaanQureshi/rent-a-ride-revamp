import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcrypt";

// Load .env.local first, then .env (without overwriting existing env vars)
const rootDir = process.cwd();
const envLocalPath = path.join(rootDir, ".env.local");
const envPath = path.join(rootDir, ".env");
if (fs.existsSync(envLocalPath)) dotenv.config({ path: envLocalPath });
if (fs.existsSync(envPath)) dotenv.config({ path: envPath });

const DRY_RUN = process.argv.includes("--dry-run");
const RESET = process.argv.includes("--reset");
const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || "DemoPass123!";
const DB_NAME = "rentcar";

// ---------- Schemas (matching models/*.ts) ----------
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    role: { type: String, enum: ["provider", "user"], default: "user", required: true },
    password: { type: String, required: true, minlength: 6, select: false },
    address: { type: String, trim: true },
  },
  { timestamps: true }
);

const VehicleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    fuel_type: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    availability: { type: String, enum: ["Yes", "No"], default: "Yes" },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    address: { type: String, trim: true },
    city: { type: String, trim: true },
    Vehicletype: { type: String, enum: ["bike", "car", "pickup"], required: true },
    image: { type: [String], default: [] },
    images: { type: [String], default: [] },
    fromavailabilityDate: { type: String, default: "" },
    toavailabilityDate: { type: String, default: "" },
    bookedfromDate: { type: String, default: "" },
    bookedtillDate: { type: String, default: "" },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const BookingsSchema = new mongoose.Schema(
  {
    bookingNumber: { type: String, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    vehicle_name: { type: String, default: "none", trim: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, min: 1 },
    dailyRate: { type: Number, min: 0 },
    totalprice: { type: Number, required: true, min: 0 },
    paymentmethod: { type: String, required: true },
    Delivery_status: {
      type: String,
      enum: [
        "Delivered",
        "Accepted Waiting for Delivery",
        "Booked Waiting for initial Payment",
        "Declined",
        "cancelled",
        "Cancelled",
        "received",
        "Booked Waiting for Confirmation",
      ],
      default: "Booked Waiting for Confirmation",
    },
    cancelledBy: { type: String, enum: ["renter", "provider"] },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    Vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle", required: true },
    userDeleted: { type: Boolean, default: false },
    providerDeleted: { type: Boolean, default: false },
    providerasUserDeleted: { type: Boolean, default: false },
    provider_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

const DocSchema = new mongoose.Schema(
  {
    car_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle" },
    booking_id: { type: mongoose.Schema.Types.ObjectId, ref: "bookings", required: true },
    image: { type: [String], default: [] },
    files: {
      type: [
        {
          url: { type: String, required: true },
          kind: {
            type: String,
            enum: ["slip", "license", "id_front", "id_back", "other"],
            default: "other",
          },
        },
      ],
      default: [],
    },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const ReviewSchema = new mongoose.Schema({
  Vehicle_id: { type: mongoose.Schema.Types.ObjectId, ref: "Vehicle" },
  name: String,
  review: String,
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
});

const User = mongoose.models.User || mongoose.model("User", UserSchema);
const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", VehicleSchema);
const Booking = mongoose.models.bookings || mongoose.model("bookings", BookingsSchema);
const Doc = mongoose.models.Doc || mongoose.model("Doc", DocSchema);
const Review = mongoose.models.Review || mongoose.model("Review", ReviewSchema);

// ---------- Demo Seed Data ----------
const DEMO_USERS = [
  {
    key: "provider_ahmed",
    name: "Ahmed Raza (Demo Provider)",
    email: "provider1@rentaride.demo",
    phone: "+92 300 5550101",
    role: "provider",
    address: "42 Clifton Road, Block 4, Karachi",
  },
  {
    key: "provider_sara",
    name: "Sara Khan (Demo Provider)",
    email: "provider2@rentaride.demo",
    phone: "+92 321 5550102",
    role: "provider",
    address: "18 MM Alam Road, Gulberg III, Lahore",
  },
  {
    key: "provider_omar",
    name: "Omar Malik (Demo Provider)",
    email: "provider3@rentaride.demo",
    phone: "+92 333 5550103",
    role: "provider",
    address: "7 Jinnah Avenue, Blue Area, Islamabad",
  },
  {
    key: "renter_ali",
    name: "Ali Hassan (Demo Renter)",
    email: "renter1@rentaride.demo",
    phone: "+92 301 5550201",
    role: "user",
    address: "15 Street 12, DHA Phase 5, Lahore",
  },
  {
    key: "renter_ayesha",
    name: "Ayesha Noor (Demo Renter)",
    email: "renter2@rentaride.demo",
    phone: "+92 345 5550202",
    role: "user",
    address: "98 Bahria Town, Sector C, Rawalpindi",
  },
  {
    key: "renter_bilal",
    name: "Bilal Siddiqui (Demo Renter)",
    email: "renter3@rentaride.demo",
    phone: "+92 312 5550203",
    role: "user",
    address: "23 Shahrah-e-Faisal, PECHS, Karachi",
  },
];

// 7 vehicles across every category (car, bike, pickup/truck) and both fuel types (Petrol, Diesel)
// Each vehicle has its own photorealistic local image in public/demo/
const DEMO_VEHICLES = [
  // ---- CARS (car) ----
  {
    key: "car_civic",
    providerKey: "provider_sara",
    name: "Honda Civic Hatchback",
    model: "2023",
    Vehicletype: "car",
    fuel_type: "Petrol",
    color: "White",
    price: 62,
    availability: "Yes",
    city: "Lahore",
    address: "18 MM Alam Road, Gulberg III, Lahore",
    description:
      "Sporty compact hatchback ideal for city cruising and weekend getaways. Features CarPlay, lane-keep assist, rear camera, and fold-flat rear cargo space.",
    image: ["/demo/car-civic.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },
  {
    key: "car_suv_diesel",
    providerKey: "provider_omar",
    name: "Toyota Fortuner Sigma 4",
    model: "2024",
    Vehicletype: "car",
    fuel_type: "Diesel",
    color: "Gray",
    price: 118,
    availability: "Yes",
    city: "Islamabad",
    address: "7 Jinnah Avenue, Blue Area, Islamabad",
    description:
      "Full-size 7-seater diesel SUV built for family tours and highway climbs. Strong turbo-diesel torque, 4x4 mode, leather interior, and generous luggage capacity.",
    image: ["/demo/car-suv-diesel.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },
  {
    key: "car_sedan_diesel",
    providerKey: "provider_ahmed",
    name: "BMW 320d Touring",
    model: "2023",
    Vehicletype: "car",
    fuel_type: "Diesel",
    color: "Black",
    price: 135,
    availability: "No", // Paused demo vehicle so paused badge/state is visible
    city: "Karachi",
    address: "42 Clifton Road, Block 4, Karachi",
    description:
      "Refined executive diesel touring sedan currently paused for scheduled maintenance. Includes heated seats, panoramic sunroof, and premium sound system.",
    image: ["/demo/car-sedan-black.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },

  // ---- BIKES (bike) ----
  {
    key: "bike_street",
    providerKey: "provider_sara",
    name: "Yamaha MT-07 Street",
    model: "2024",
    Vehicletype: "bike",
    fuel_type: "Petrol",
    color: "Yellow",
    price: 38,
    availability: "Yes",
    city: "Lahore",
    address: "18 MM Alam Road, Gulberg III, Lahore",
    description:
      "Agile twin-cylinder naked street bike with upright ergonomics, ABS braking, and punchy mid-range torque. Helmet and disc lock included on request.",
    image: ["/demo/bike-street.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },
  {
    key: "bike_cruiser",
    providerKey: "provider_omar",
    name: "Kawasaki Vulcan S Cruiser",
    model: "2023",
    Vehicletype: "bike",
    fuel_type: "Petrol",
    color: "Green",
    price: 42,
    availability: "Yes",
    city: "Islamabad",
    address: "7 Jinnah Avenue, Blue Area, Islamabad",
    description:
      "Relaxed low-slung cruiser tuned for smooth open-road riding. Low seat height, dual-channel ABS, and comfortable passenger backrest.",
    image: ["/demo/bike-cruiser.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },

  // ---- PICKUPS / TRUCKS (pickup) ----
  {
    key: "pickup_hilux",
    providerKey: "provider_ahmed",
    name: "Toyota Hilux Revo Rocco",
    model: "2024",
    Vehicletype: "pickup",
    fuel_type: "Diesel",
    color: "Gray",
    price: 112,
    availability: "Yes",
    city: "Karachi",
    address: "42 Clifton Road, Block 4, Karachi",
    description:
      "Dependable 4x4 diesel crew-cab pickup truck ideal for both work hauling and rugged road trips. Bed liner, tow bar, hill-descent control, and rear diff lock.",
    image: ["/demo/pickup-hilux.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },
  {
    key: "pickup_ranger",
    providerKey: "provider_omar",
    name: "Ford Ranger Wildtrak 4x4",
    model: "2023",
    Vehicletype: "pickup",
    fuel_type: "Diesel",
    color: "Tan",
    price: 128,
    availability: "Yes",
    city: "Islamabad",
    address: "7 Jinnah Avenue, Blue Area, Islamabad",
    description:
      "Capable off-road diesel pickup truck featuring all-terrain tires, 360-degree camera, roller shutter bed cover, and dual-cab comfort for 5 adults.",
    image: ["/demo/pickup-ranger.jpg"],
    fromavailabilityDate: "2026-12-01",
    toavailabilityDate: "2027-06-30",
  },
];

function toDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
function diffDays(start, end) {
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}
function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart.getTime() <= bEnd.getTime() && aEnd.getTime() >= bStart.getTime();
}

// 11 linked bookings across all statuses, including multiple non-overlapping dates per vehicle
// and provider-as-user bookings!
const DEMO_BOOKINGS = [
  {
    bookingNumber: "RAR-DEMO-0001",
    vehicleKey: "car_civic",
    renterKey: "renter_ali",
    startDate: "2027-01-10",
    endDate: "2027-01-14",
    paymentmethod: "banktransfer",
    Delivery_status: "Booked Waiting for Confirmation",
    hasDocs: false,
  },
  // PROVIDER-AS-USER: Ahmed rents Sara's street bike
  {
    bookingNumber: "RAR-DEMO-0002",
    vehicleKey: "bike_street",
    renterKey: "provider_ahmed",
    startDate: "2027-01-18",
    endDate: "2027-01-21",
    paymentmethod: "online",
    Delivery_status: "Booked Waiting for Confirmation",
    hasDocs: false,
  },
  // Waiting for Initial Payment (no slip yet -> renter can test Upload Documents)
  {
    bookingNumber: "RAR-DEMO-0003",
    vehicleKey: "car_civic",
    renterKey: "renter_ayesha",
    startDate: "2027-01-03",
    endDate: "2027-01-06",
    paymentmethod: "online",
    Delivery_status: "Booked Waiting for initial Payment",
    hasDocs: false,
  },
  // Waiting for Initial Payment (WITH docs uploaded -> provider can view slip & Confirm Booking)
  {
    bookingNumber: "RAR-DEMO-0004",
    vehicleKey: "pickup_hilux",
    renterKey: "renter_bilal",
    startDate: "2027-01-12",
    endDate: "2027-01-17",
    paymentmethod: "banktransfer",
    Delivery_status: "Booked Waiting for initial Payment",
    hasDocs: true,
  },
  // Accepted Waiting for Delivery
  {
    bookingNumber: "RAR-DEMO-0005",
    vehicleKey: "car_suv_diesel",
    renterKey: "renter_ali",
    startDate: "2027-01-02",
    endDate: "2027-01-06",
    paymentmethod: "banktransfer",
    Delivery_status: "Accepted Waiting for Delivery",
    hasDocs: true,
  },
  // Accepted Waiting for Delivery (PROVIDER-AS-USER: Sara rents Omar's pickup truck)
  {
    bookingNumber: "RAR-DEMO-0006",
    vehicleKey: "pickup_ranger",
    renterKey: "provider_sara",
    startDate: "2027-01-20",
    endDate: "2027-01-24",
    paymentmethod: "online",
    Delivery_status: "Accepted Waiting for Delivery",
    hasDocs: true,
  },
  // Delivered (active)
  {
    bookingNumber: "RAR-DEMO-0007",
    vehicleKey: "bike_cruiser",
    renterKey: "renter_bilal",
    startDate: "2026-12-23",
    endDate: "2026-12-27",
    paymentmethod: "online",
    Delivery_status: "Delivered",
    hasDocs: true,
  },
  // Completed / received (contributes to provider earnings & past tab)
  {
    bookingNumber: "RAR-DEMO-0008",
    vehicleKey: "pickup_hilux",
    renterKey: "renter_ali",
    startDate: "2026-12-08",
    endDate: "2026-12-12",
    paymentmethod: "banktransfer",
    Delivery_status: "received",
    hasDocs: true,
  },
  // Completed / received
  {
    bookingNumber: "RAR-DEMO-0009",
    vehicleKey: "bike_cruiser",
    renterKey: "renter_ayesha",
    startDate: "2026-12-10",
    endDate: "2026-12-13",
    paymentmethod: "online",
    Delivery_status: "received",
    hasDocs: true,
  },
  // Declined
  {
    bookingNumber: "RAR-DEMO-0010",
    vehicleKey: "bike_street",
    renterKey: "renter_ayesha",
    startDate: "2027-02-02",
    endDate: "2027-02-05",
    paymentmethod: "banktransfer",
    Delivery_status: "Declined",
    hasDocs: false,
  },
  // Cancelled by renter
  {
    bookingNumber: "RAR-DEMO-0011",
    vehicleKey: "pickup_ranger",
    renterKey: "renter_bilal",
    startDate: "2027-02-10",
    endDate: "2027-02-14",
    paymentmethod: "online",
    Delivery_status: "cancelled",
    cancelledBy: "renter",
    hasDocs: false,
  },
];

const DEMO_REVIEWS = [
  {
    vehicleKey: "pickup_hilux",
    userKey: "renter_ali",
    review: "Demo review: Strong diesel pickup, spotless cabin, and easy handover.",
  },
  {
    vehicleKey: "bike_cruiser",
    userKey: "renter_ayesha",
    review: "Demo review: Comfortable cruiser for weekend rides and well maintained.",
  },
  {
    vehicleKey: "car_civic",
    userKey: "renter_bilal",
    review: "Demo review: Smooth city drive and very clean hatchback interior.",
  },
];

const SAMPLE_DOC_IMAGES = [
  { url: "/demo/docs/sample-slip.svg", kind: "slip" },
  { url: "/demo/docs/sample-license.svg", kind: "license" },
  { url: "/demo/docs/sample-id-front.svg", kind: "id_front" },
  { url: "/demo/docs/sample-id-back.svg", kind: "id_back" },
];

function validateNoOverlaps() {
  const activeByVehicle = new Map();
  for (const b of DEMO_BOOKINGS) {
    if (b.Delivery_status === "Declined" || b.Delivery_status === "cancelled") continue;
    const s = toDate(b.startDate);
    const e = toDate(b.endDate);
    if (e < s) throw new Error(`Invalid dates on ${b.bookingNumber}`);
    const list = activeByVehicle.get(b.vehicleKey) || [];
    for (const other of list) {
      if (rangesOverlap(s, e, other.s, other.e)) {
        throw new Error(
          `Overlap detected on ${b.vehicleKey}: ${b.bookingNumber} vs ${other.bookingNumber}`
        );
      }
    }
    list.push({ s, e, bookingNumber: b.bookingNumber });
    activeByVehicle.set(b.vehicleKey, list);
  }
}

async function run() {
  validateNoOverlaps();

  const vehicleMap = new Map(DEMO_VEHICLES.map((v) => [v.key, v]));
  const summary = {
    users: DEMO_USERS.length,
    providers: DEMO_USERS.filter((u) => u.role === "provider").length,
    renters: DEMO_USERS.filter((u) => u.role === "user").length,
    vehicles: DEMO_VEHICLES.length,
    cars: DEMO_VEHICLES.filter((v) => v.Vehicletype === "car").length,
    bikes: DEMO_VEHICLES.filter((v) => v.Vehicletype === "bike").length,
    pickups: DEMO_VEHICLES.filter((v) => v.Vehicletype === "pickup").length,
    bookings: DEMO_BOOKINGS.length,
    docs: DEMO_BOOKINGS.filter((b) => b.hasDocs).length,
    reviews: DEMO_REVIEWS.length,
  };

  if (DRY_RUN) {
    let missing = 0;
    console.log("DRY RUN OK — Zero booking date overlaps detected.");
    console.log(JSON.stringify(summary, null, 2));
    console.log("Vehicles & images:");
    for (const v of DEMO_VEHICLES) {
      const ok = fs.existsSync(path.join(rootDir, "public", v.image[0].replace(/^\//, "")));
      if (!ok) missing += 1;
      console.log(
        `  - [${v.Vehicletype}] ${v.name} (${v.fuel_type}, $${v.price}/day, avail=${v.availability}) img=${ok ? "OK" : "MISSING"}`
      );
    }
    console.log("Sample documents:");
    for (const d of SAMPLE_DOC_IMAGES) {
      const ok = fs.existsSync(path.join(rootDir, "public", d.url.replace(/^\//, "")));
      if (!ok) missing += 1;
      console.log(`  - [doc:${d.kind}] ${d.url} ${ok ? "OK" : "MISSING"}`);
    }
    if (missing > 0) process.exit(1);
    return;
  }

  const MONGODB_URL = process.env.MONGODB_URL;
  if (!MONGODB_URL) {
    console.error("ERROR: MONGODB_URL is not set.");
    console.error("Add your remote MongoDB Atlas URL to .env.local, then run: npm run seed");
    process.exit(1);
  }

  console.log(`Connecting to remote MongoDB database "${DB_NAME}"...`);
  await mongoose.connect(MONGODB_URL, { dbName: DB_NAME, serverSelectionTimeoutMS: 10000 });
  console.log("Connected.");

  try {
    const demoEmails = DEMO_USERS.map((u) => u.email.toLowerCase());
    const demoBookingNumbers = DEMO_BOOKINGS.map((b) => b.bookingNumber);

    if (RESET) {
      console.log("Resetting previous demo records only...");
      const oldUsers = await User.find({ email: { $in: demoEmails } }).select("_id").lean();
      const oldUserIds = oldUsers.map((u) => u._id);
      const oldVehicles = await Vehicle.find({ provider_id: { $in: oldUserIds } }).select("_id").lean();
      const oldVehicleIds = oldVehicles.map((v) => v._id);
      const oldBookings = await Booking.find({
        $or: [
          { bookingNumber: { $in: demoBookingNumbers } },
          { user_id: { $in: oldUserIds } },
          { provider_id: { $in: oldUserIds } },
        ],
      })
        .select("_id")
        .lean();
      const oldBookingIds = oldBookings.map((b) => b._id);

      await Promise.all([
        Doc.deleteMany({ booking_id: { $in: oldBookingIds } }),
        Review.deleteMany({
          $or: [{ Vehicle_id: { $in: oldVehicleIds } }, { user_id: { $in: oldUserIds } }],
        }),
        Booking.deleteMany({ _id: { $in: oldBookingIds } }),
        Vehicle.deleteMany({ _id: { $in: oldVehicleIds } }),
        User.deleteMany({ _id: { $in: oldUserIds } }),
      ]);
      console.log("Previous demo records removed.");
    }

    // 1. Upsert Users (bcrypt hashed passwords)
    const hashedPassword = await bcrypt.hash(DEMO_PASSWORD, 12);
    const userDocsByKey = new Map();
    for (const u of DEMO_USERS) {
      const existing = await User.findOne({ email: u.email.toLowerCase() });
      if (existing) {
        existing.name = u.name;
        existing.phone = u.phone;
        existing.role = u.role;
        existing.address = u.address;
        existing.password = hashedPassword;
        await existing.save();
        userDocsByKey.set(u.key, existing);
      } else {
        const created = await User.create({
          name: u.name,
          email: u.email.toLowerCase(),
          phone: u.phone,
          role: u.role,
          address: u.address,
          password: hashedPassword,
        });
        userDocsByKey.set(u.key, created);
      }
    }

    // 2. Upsert Vehicles (linked to providers)
    const vehicleDocsByKey = new Map();
    for (const v of DEMO_VEHICLES) {
      const provider = userDocsByKey.get(v.providerKey);
      const payload = {
        name: v.name,
        model: v.model,
        Vehicletype: v.Vehicletype,
        fuel_type: v.fuel_type,
        color: v.color,
        price: v.price,
        availability: v.availability,
        city: v.city,
        address: v.address,
        description: v.description,
        image: v.image,
        images: v.image,
        fromavailabilityDate: v.fromavailabilityDate,
        toavailabilityDate: v.toavailabilityDate,
        provider_id: provider._id,
      };
      const doc = await Vehicle.findOneAndUpdate(
        { name: v.name, provider_id: provider._id },
        { $set: payload },
        { new: true, upsert: true }
      );
      vehicleDocsByKey.set(v.key, doc);
    }

    // 3. Upsert Bookings & linked Docs
    let docsSeeded = 0;
    const latestBookingByVehicle = new Map();

    for (const b of DEMO_BOOKINGS) {
      const vDef = vehicleMap.get(b.vehicleKey);
      const vDoc = vehicleDocsByKey.get(b.vehicleKey);
      const renter = userDocsByKey.get(b.renterKey);
      const provider = userDocsByKey.get(vDef.providerKey);
      const start = toDate(b.startDate);
      const end = toDate(b.endDate);
      const days = diffDays(start, end);
      const totalprice = Math.round(days * vDoc.price * 100) / 100;

      const bookingPayload = {
        bookingNumber: b.bookingNumber,
        name: renter.name,
        email: renter.email,
        phone: renter.phone,
        address: renter.address,
        vehicle_name: vDoc.name,
        Vehicle_id: vDoc._id,
        user_id: renter._id,
        provider_id: provider._id,
        startDate: start,
        endDate: end,
        days,
        dailyRate: vDoc.price,
        totalprice,
        paymentmethod: b.paymentmethod,
        Delivery_status: b.Delivery_status,
        ...(b.cancelledBy ? { cancelledBy: b.cancelledBy } : {}),
        userDeleted: false,
        providerDeleted: false,
        providerasUserDeleted: false,
      };

      const bookingDoc = await Booking.findOneAndUpdate(
        { bookingNumber: b.bookingNumber },
        { $set: bookingPayload },
        { new: true, upsert: true }
      );

      if (b.Delivery_status !== "Declined" && b.Delivery_status !== "cancelled") {
        latestBookingByVehicle.set(b.vehicleKey, { start, end });
      }

      if (b.hasDocs) {
        await Doc.findOneAndUpdate(
          { booking_id: bookingDoc._id },
          {
            $set: {
              booking_id: bookingDoc._id,
              car_id: vDoc._id,
              image: SAMPLE_DOC_IMAGES.map((d) => d.url),
              files: SAMPLE_DOC_IMAGES,
              uploadedBy: renter._id,
            },
          },
          { new: true, upsert: true }
        );
        docsSeeded += 1;
      }
    }

    for (const [vKey, range] of latestBookingByVehicle.entries()) {
      const vDoc = vehicleDocsByKey.get(vKey);
      if (vDoc) {
        await Vehicle.findByIdAndUpdate(vDoc._id, {
          $set: {
            bookedfromDate: range.start.toISOString(),
            bookedtillDate: range.end.toISOString(),
          },
        });
      }
    }

    // 4. Upsert Reviews
    for (const r of DEMO_REVIEWS) {
      const vDoc = vehicleDocsByKey.get(r.vehicleKey);
      const userDoc = userDocsByKey.get(r.userKey);
      await Review.findOneAndUpdate(
        { Vehicle_id: vDoc._id, user_id: userDoc._id },
        {
          $set: {
            Vehicle_id: vDoc._id,
            user_id: userDoc._id,
            name: userDoc.name,
            review: r.review,
          },
        },
        { new: true, upsert: true }
      );
    }

    console.log("Seed complete! Summary:", { ...summary, docs: docsSeeded });
    console.log(`All demo accounts use password: ${DEMO_PASSWORD}`);
    for (const u of DEMO_USERS) {
      console.log(`  - [${u.role}] ${u.email} (${u.name})`);
    }
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
