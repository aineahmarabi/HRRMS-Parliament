"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#FAF8F3", color: "#17181A", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <div style={{ textAlign: "center", maxWidth: 480, padding: 24 }}>
          <h1 style={{ color: "#0B4F2E" }}>Parliament of Kenya</h1>
          <p>The system encountered an unexpected error. Please try again.</p>
          <button onClick={reset} style={{ background: "#0B4F2E", color: "#fff", border: 0, padding: "10px 20px", borderRadius: 6, cursor: "pointer" }}>Reload</button>
        </div>
      </body>
    </html>
  );
}
