export const dynamic = "force-dynamic";

import Link from "next/link";

export default function NotFound() {
  return (
    <div style={{
      minHeight: "100svh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "ui-sans-serif, system-ui, sans-serif",
      background: "#ede7d8",
      color: "#16130e",
    }}>
      <img src="/assay-logo.png" alt="ASSAY" style={{ width: 48, marginBottom: 24, opacity: 0.4 }} />
      <p style={{ fontFamily: "Georgia, serif", fontSize: 18, color: "rgba(22,19,14,0.6)", margin: "0 0 20px" }}>
        Page not found.
      </p>
      <Link href="/" style={{ color: "#c7452b", fontWeight: 600 }}>← Back to ASSAY</Link>
    </div>
  );
}
