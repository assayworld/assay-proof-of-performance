"use client";

export interface ProofCardData {
  wallet: string;
  pnlBps: number;
  maxDrawdownBps: number;
  fillCount: number;
  fromBlock: number;
  toBlock: number;
  withinLimits: boolean;
}

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function ProofCard({ data }: { data: ProofCardData }) {
  const pct = data.pnlBps / 100;
  return (
    <div className="card">
      <img className="stamp" src="/assay-logo.png" alt="ASSAY" />
      <div className="verified">Proven · Not claimed</div>
      <div className="metric">
        {pct > 0 ? "+" : ""}
        {pct.toFixed(2)}%
      </div>
      <div className="sub" style={{ margin: 0 }}>
        Verified on real Robinhood Chain fills for {short(data.wallet)}
      </div>
      <div className="grid">
        <div>
          <div className="k">Max drawdown</div>
          <div className="v">{(data.maxDrawdownBps / 100).toFixed(2)}%</div>
        </div>
        <div>
          <div className="k">Risk limits</div>
          <div className="v">
            <span
              className={`pill ${data.withinLimits ? "pill-ok" : "pill-no"}`}
            >
              {data.withinLimits ? "Within" : "Breached"}
            </span>
          </div>
        </div>
        <div>
          <div className="k">Fills proven</div>
          <div className="v">{data.fillCount}</div>
        </div>
        <div>
          <div className="k">Block window</div>
          <div className="v mono">
            {data.fromBlock}–{data.toBlock}
          </div>
        </div>
      </div>
    </div>
  );
}
