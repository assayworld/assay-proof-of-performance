"use client";

import { ConnectWallet } from "./ConnectWallet";
import { Leaderboard } from "./Leaderboard";
import { ProvePanel } from "./ProvePanel";
import Link from "next/link";

// Uniswap deep-link: swap to $ASSAY on RHC
// Update ASSAY_TOKEN_ADDRESS once the token is deployed
const UNISWAP_ASSAY_URL = "https://app.uniswap.org/swap?chain=robinhoodchain&outputCurrency=NATIVE";

function BuyAssayButton() {
  return (
    <a
      href={UNISWAP_ASSAY_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn-ghost"
      style={{ whiteSpace: "nowrap" }}
    >
      Buy $ASSAY
    </a>
  );
}

function SocialLinks() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: 0.5 }}>
      <a
        href="https://x.com/assayworld"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="X / Twitter"
        style={{ color: "var(--ink)", display: "inline-flex", transition: "opacity 0.15s" }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = "")}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      </a>
      <a
        href="https://github.com/assayworld"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub"
        style={{ color: "var(--ink)", display: "inline-flex", transition: "opacity 0.15s" }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = "")}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
        </svg>
      </a>
    </div>
  );
}

export function AppShell() {
  return (
    <>
      <header className="site-header" style={{ padding: "0 32px" }}>
        <div className="row" style={{ maxWidth: "none", width: "100%", height: "100%" }}>
          <Link href="/" className="brand" style={{ textDecoration: "none" }}>
            <img src="/assay-logo.png" alt="ASSAY" />
            <span className="wordmark">ASSAY</span>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <SocialLinks />
            <BuyAssayButton />
            <ConnectWallet />
          </div>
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
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>ASSAY · Proven. Not claimed.</span>
          <div style={{ display: "flex", gap: 16 }}>
            <a href="https://x.com/assayworld" target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink)", opacity: 0.5, fontSize: 13 }}>X</a>
            <a href="https://github.com/assayworld" target="_blank" rel="noopener noreferrer" style={{ color: "var(--ink)", opacity: 0.5, fontSize: 13 }}>GitHub</a>
            <Link href="/docs" style={{ color: "var(--ink)", opacity: 0.5, fontSize: 13 }}>Docs</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
