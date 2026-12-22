"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ background: "#0D0F12", color: "#F4F1EA", fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
          }}
        >
          <div
            style={{
              maxWidth: "460px",
              width: "100%",
              textAlign: "center",
              border: "1px solid #2C323A",
              background: "#161A1F",
              borderRadius: "6px",
              padding: "40px 28px",
            }}
          >
            <h1 style={{ fontSize: "2rem", marginBottom: "12px", textTransform: "uppercase" }}>
              Something went wrong
            </h1>
            <p style={{ color: "#A7ADB6", marginBottom: "24px" }}>
              An unexpected error occurred. Please try reloading the page.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                background: "#F5C518",
                color: "#0D0F12",
                border: "none",
                borderRadius: "6px",
                padding: "12px 24px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
