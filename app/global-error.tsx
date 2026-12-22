"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ background: "#FFFFFF", color: "#14171A", fontFamily: "system-ui, sans-serif" }}>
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
              maxWidth: "440px",
              width: "100%",
              textAlign: "center",
              border: "1px solid #E5E7EB",
              background: "#F6F5F2",
              borderRadius: "24px",
              padding: "40px 28px",
            }}
          >
            <h1 style={{ fontSize: "1.75rem", marginBottom: "12px" }}>Something went wrong</h1>
            <p style={{ color: "#64748B", marginBottom: "24px" }}>
              An unexpected error occurred. Please try reloading the page.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                background: "#0F3D2E",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "999px",
                padding: "12px 24px",
                fontWeight: 600,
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
