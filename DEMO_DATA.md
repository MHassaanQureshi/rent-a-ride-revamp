# Demo Data Guide (Remote MongoDB)

This project includes an idempotent seed script ([seed.mjs](scripts/seed.mjs)) that writes linked demo data directly into your **remote MongoDB `rentcar` database** (not local JSON/mock files).

## 1. Run against your MongoDB database

Create `.env.local` in the project root with your remote MongoDB Atlas connection string:

```env
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
NEXTAUTH_SECRET=<your-secret>
NEXTAUTH_URL=http://localhost:3000
```

Then run:

```bash
# Seed or update demo records in MongoDB (safe to re-run)
npm run seed

# Wipe ONLY demo records and re-seed fresh
npm run seed:reset

# Validate data, date overlaps, and local image files without touching DB
npm run seed:dry-run
```

## 2. Demo accounts

All demo accounts share the password: **`DemoPass123!`** (override with `DEMO_SEED_PASSWORD`).

| Role | Name | Email | City |
|---|---|---|---|
| Provider | Ahmed Raza (Demo Provider) | `provider1@rentaride.demo` | Karachi |
| Provider | Sara Khan (Demo Provider) | `provider2@rentaride.demo` | Lahore |
| Provider | Omar Malik (Demo Provider) | `provider3@rentaride.demo` | Islamabad |
| User (Renter) | Ali Hassan (Demo Renter) | `renter1@rentaride.demo` | Lahore |
| User (Renter) | Ayesha Noor (Demo Renter) | `renter2@rentaride.demo` | Rawalpindi |
| User (Renter) | Bilal Siddiqui (Demo Renter) | `renter3@rentaride.demo` | Karachi |

## 3. Fleet seeded (7 vehicles — all categories & fuel filters)

Every vehicle has its own photorealistic image saved locally in `public/demo/`:

- **Cars (`car`, 3):**
  - Honda Civic Hatchback — 2023, Petrol, White, \$62/day (`public/demo/car-civic.jpg`, Active)
  - Toyota Fortuner Sigma 4 — 2024, Diesel, Gray, \$118/day (`public/demo/car-suv-diesel.jpg`, Active)
  - BMW 320d Touring — 2023, Diesel, Black, \$135/day (`public/demo/car-sedan-black.jpg`, **Paused**)
- **Bikes (`bike`, 2):**
  - Yamaha MT-07 Street — 2024, Petrol, Yellow, \$38/day (`public/demo/bike-street.jpg`, Active)
  - Kawasaki Vulcan S Cruiser — 2023, Petrol, Green, \$42/day (`public/demo/bike-cruiser.jpg`, Active)
- **Pickups / Trucks (`pickup`, 2):**
  - Toyota Hilux Revo Rocco — 2024, Diesel, Gray, \$112/day (`public/demo/pickup-hilux.jpg`, Active)
  - Ford Ranger Wildtrak 4x4 — 2023, Diesel, Tan, \$128/day (`public/demo/pickup-ranger.jpg`, Active)

## 4. Linked bookings (11), documents (6) & reviews (3)

Covers every booking status, multiple non-overlapping dates per vehicle, and provider-as-renter flows:

- `Booked Waiting for Confirmation` (2 — includes provider-as-user `RAR-DEMO-0002`)
- `Booked Waiting for initial Payment` (2 — `RAR-DEMO-0003` ready to upload docs; `RAR-DEMO-0004` has demo docs uploaded and is ready to **Confirm Booking**)
- `Accepted Waiting for Delivery` (2 — includes provider-as-user `RAR-DEMO-0006`)
- `Delivered` (1)
- `received` (2 completed bookings contributing to Provider Dashboard stats & earnings)
- `Declined` (1)
- `cancelled` (1, `cancelledBy: "renter"`)

6 linked `Doc` records reference clearly watermarked sample SVGs in `public/demo/docs/`. 3 linked `Review` records reference vehicles and renters.
