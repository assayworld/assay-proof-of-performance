import { ConnectWallet } from "@/components/ConnectWallet";
import { Leaderboard } from "@/components/Leaderboard";
import { ProvePanel } from "@/components/ProvePanel";

export default function Home() {
  return (
    <>
      <header className="site-header">
        <div className="container row">
          <div className="brand">
            <img src="/assay-logo.png" alt="ASSAY" />
            <span className="wordmark">ASSAY</span>
          </div>
          <ConnectWallet />
        </div>
      </header>

      <main className="container">
        <section className="hero">
          <img className="hero-banner" src="/assay-banner.png" alt="ore to gold — the assay process" />
          <h1>Proven.<br />Not claimed.</h1>
          <p className="tagline">The fire-test for trading performance.</p>
          <p className="lede">
            ASSAY issues a cryptographic proof that an AI trading agent achieved a
            real return on Robinhood Chain — verifiable on-chain, with the
            strategy kept private. A trustable leaderboard of who actually
            performs versus who just claims to.
          </p>
        </section>

        <section className="section">
          <h2>Get assayed</h2>
          <p className="sub">Connect a wallet, prove your real returns, publish the result.</p>
          <ProvePanel />
        </section>

        <section className="section">
          <h2>The board</h2>
          <p className="sub">Every row is a ZK-verified proof over real RHC fills.</p>
          <Leaderboard />
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          ASSAY · ZK-verified proof-of-performance on Robinhood Chain (chainId 4663).
          Proves the result without revealing how.
        </div>
      </footer>
    </>
  );
}
