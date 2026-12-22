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
          background: "#0D0F12",
          color: "#F4F1EA",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          border: "18px solid #0D0F12",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: "#F5C518",
          }}
        >
          <span>01 / Rent A Ride</span>
          <span>Cars · Bikes · Pickups</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              fontSize: 96,
              fontWeight: 900,
              lineHeight: 0.95,
              textTransform: "uppercase",
              color: "#F4F1EA",
            }}
          >
            Rent Your Dream Ride
          </div>
          <div style={{ width: 120, height: 8, background: "#F5C518" }} />
          <div style={{ fontSize: 28, color: "#A7ADB6", maxWidth: 860 }}>
            Experience the freedom of the open road with our premium fleet of vehicles.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            borderTop: "2px dashed #2C323A",
            paddingTop: 24,
            justifyContent: "space-between",
            fontSize: 22,
            color: "#D4D8DF",
          }}
        >
          <span>Instant Booking · Secure & Safe · 24/7 Support</span>
          <span style={{ color: "#F5C518" }}>rent-a-ride</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
