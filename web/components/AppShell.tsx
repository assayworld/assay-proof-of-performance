"use client";

import { ConnectWallet } from "./ConnectWallet";
import { Leaderboard } from "./Leaderboard";
import { ProvePanel } from "./ProvePanel";
import Link from "next/link";

export function AppShell() {
  return (
    <>
      <header className="site-header">
        <div className="container row">
          <Link href="/" className="brand" style={{ textDecoration: "none" }}>
            <img src="/assay-logo.png" alt="ASSAY" />
            <span className="wordmark">ASSAY</span>
          </Link>
          <ConnectWallet />
        </div>
      </header>

      <main className="container">
        <section className="hero" style={{ paddingTop: 40 }}>
          <h1 style={{ fontSize: "clamp(32px,4vw,52px)", fontFamily: "var(--serif)", margin: "0 0 12px" }}>
            Prove your returns.
          </h1>
          <p className="lede">
            Connect a wallet, generate a ZK proof of real performance on Robinhood Chain,
            publish to the registry.
          </p>
        </section>

        <section className="section">
          <h2>Get assayed</h2>
          <p className="sub">Your strategy stays private. Only the result is proven.</p>
          <ProvePanel />
        </section>

        <section className="section">
          <h2>The board</h2>
          <p className="sub">Every row is a ZK-verified proof over real RHC fills.</p>
          <Leaderboard />
        </section>
      </main>

      <footer className="footer">
        <div className="container">ASSAY · Proven. Not claimed.</div>
      </footer>
    </>
  );
}
