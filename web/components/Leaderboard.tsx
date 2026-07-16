"use client";

import { useReadContract } from "wagmi";
import { ASSAY_REGISTRY_ADDRESS, assayRegistryAbi } from "@/lib/registry";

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

  if (isLoading) return <p className="sub">Loading proofs…</p>;
  if (error) return <p className="sub">Failed to read registry.</p>;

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
        </tr>
      </thead>
      <tbody>
        {merged.map((r, i) => (
          <tr key={r.wallet}>
            <td className="rank">{i + 1}</td>
            <td className="mono">{short(r.wallet)}</td>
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
          </tr>
        ))}
      </tbody>
    </table>
  );
}
