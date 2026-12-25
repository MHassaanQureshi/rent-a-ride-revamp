#  Rent-a-Ride – Full Stack Car Rental App

Rent-a-Ride is a full-stack car rental service built with **Next.js**, **Tailwind CSS**, **MongoDB**, **Mongoose**, **NextAuth.js**, and **shadcn/ui**. It allows users to browse available rides, book rentals, and manage their bookings through a sleek and responsive interface.

---


- **Frontend**: Next.js (App Router), Tailwind CSS, shadcn/ui
- **Backend**: Next.js API routes, MongoDB, Mongoose
- **Auth**: NextAuth.js (Google or Email-based)
- **Styling**: Tailwind + shadcn components

---


Follow these instructions to get the app running on your local machine.

---


cd rent-a-ride
install dependencies
npm install
# or
yarn install


set up .env.local file

# MongoDB
MONGODB_URL=mongodb+srv://<username>:<password>@cluster0.ksogz0t.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0

# NextAuth
NEXTAUTH_SECRET=your_nextauth_secret
to get NEXTAUTH_SECRET run command : openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000

# Founder / Super Admin access
ADMIN_EMAILS=
SUPERADMIN_EMAIL=
SUPERADMIN_PASSWORD=

# Optional
GEMINI_API_KEY=                      # AI booking assistant
CRON_SECRET=                         # protects the overdue / expired-request job
PLATFORM_FEE_PERCENT=                # added to the renter's bill, default 20
PROVIDER_FEE_PERCENT=                # taken from the provider's payout, default 20
CANCELLATION_REFUND_FLEXIBLE=        # default 100
CANCELLATION_REFUND_MODERATE=        # default 50
CANCELLATION_REFUND_STRICT=          # default 0
REQUIRE_RENTER_VERIFICATION=         # "true" = only renters with verified documents can book
NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED=   # "true" = allow the demo payment in production (no real money moves)

# Private admin URL
# Use /ops-7a9d. Do not link it publicly.

For Shadcn run:
npx shadcn@latest init
npx shadcn@latest add calendar

For Mongoose:
    npm install mongoose
npm run dev
# or
yarn dev
