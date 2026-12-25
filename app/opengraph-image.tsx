import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FFFFFF",
          color: "#14171A",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          border: "16px solid #F6F5F2",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 20,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#64748B",
          }}
        >
          <span>Rent A Ride</span>
          <span>Cars · Bikes · Pickups</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 88,
              fontWeight: 700,
              lineHeight: 1.05,
              color: "#0F3D2E",
            }}
          >
            Rent Your Dream Ride
          </div>
          <div style={{ fontSize: 28, color: "#64748B", maxWidth: 860 }}>
            Experience the freedom of the open road with our premium fleet of vehicles.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            borderTop: "2px solid #E5E7EB",
            paddingTop: 24,
            justifyContent: "space-between",
            fontSize: 22,
            color: "#14171A",
          }}
        >
          <span>Instant Booking · Secure & Safe · 24/7 Support</span>
          <span style={{ color: "#0F3D2E", fontWeight: 700 }}>PKR / day</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
