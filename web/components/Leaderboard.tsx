"use client";

import { useReadContract } from "wagmi";
import { ASSAY_REGISTRY_ADDRESS, assayRegistryAbi } from "@/lib/registry";

const RHC_EXPLORER = "https://robinhoodchain.blockscout.com";

function explorerAddr(addr: string) {
  return `${RHC_EXPLORER}/address/${addr}`;
}

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function fmtPct(bps: number) {
  const pct = bps / 100;
  const sign = pct > 0 ? "+" : "";
  return `${sign}${pct.toFixed(2)}%`;
}

export function Leaderboard() {
  const configured =
    ASSAY_REGISTRY_ADDRESS && ASSAY_REGISTRY_ADDRESS.length === 42;

  const { data, isLoading, error } = useReadContract({
    address: ASSAY_REGISTRY_ADDRESS,
    abi: assayRegistryAbi,
    functionName: "leaderboard",
    args: [0n, 50n],
    query: { enabled: Boolean(configured), refetchInterval: 15_000 },
  });

  if (!configured) {
    return (
      <p className="sub">
        Registry address not configured yet. Set{" "}
        <code className="mono">NEXT_PUBLIC_ASSAY_REGISTRY_ADDRESS</code> after
        deploying <code className="mono">AssayRegistry</code>.
      </p>
    );
  }

  if (isLoading) return (
    <p className="sub" style={{ display: "flex", alignItems: "center", gap: 8 }}>
      Loading proofs…
      <span className="pulsing-dots"><span /><span /><span /></span>
    </p>
  );
  if (error) return <p className="sub">Failed to read registry: {error.message}</p>;

  const [addrs, rows] = data ?? [[], []];

  const merged = addrs
    .map((wallet, i) => ({ wallet, ...rows[i], pnlBps: Number(rows[i].pnlBps) }))
    .sort((a, b) => b.pnlBps - a.pnlBps);

  if (merged.length === 0) {
    return <p className="sub">No proofs yet. Be the first to get assayed.</p>;
  }

  return (
    <table className="board">
      <thead>
        <tr>
          <th className="rank">#</th>
          <th>Agent wallet</th>
          <th>Proven PnL</th>
          <th>Max drawdown</th>
          <th>Fills</th>
          <th>Status</th>
          <th>Proof</th>
        </tr>
      </thead>
      <tbody>
        {merged.map((r, i) => (
          <tr key={r.wallet}>
            <td className="rank">{i + 1}</td>
            <td className="mono">
              <a
                href={explorerAddr(r.wallet)}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "var(--ink)",
                  textDecoration: "underline",
                  textUnderlineOffset: "2px",
                  textDecorationColor: "rgba(22,19,14,0.3)",
                }}
              >
                {short(r.wallet)}
              </a>
            </td>
            <td className={r.pnlBps >= 0 ? "pnl-pos" : "pnl-neg"}>
              {fmtPct(r.pnlBps)}
            </td>
            <td>{(Number(r.maxDrawdownBps) / 100).toFixed(2)}%</td>
            <td>{Number(r.fillCount)}</td>
            <td>
              <span className={`pill ${r.withinLimits ? "pill-ok" : "pill-no"}`}>
                {r.withinLimits ? "Within limits" : "Breached"}
              </span>
            </td>
            <td>
              <a
                href={`${explorerAddr(ASSAY_REGISTRY_ADDRESS)}?tab=txs`}
                target="_blank"
                rel="noopener noreferrer"
                title={`fillsAnchor: ${r.fillsAnchor}\nproved at block ${Number(r.provedAt)}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                  color: "var(--ink)",
                  textDecoration: "none",
                  opacity: 0.55,
                  fontFamily: "var(--sans)",
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  padding: "2px 0",
                  borderBottom: "1px solid rgba(22,19,14,0.3)",
                  transition: "opacity 0.15s",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.55")}
              >
                ↗ verify
              </a>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
