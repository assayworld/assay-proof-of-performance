export const dynamic = "force-dynamic";

import Link from "next/link";
import "./landing.css";
import { LandingAnimations } from "@/components/LandingAnimations";

export default function Landing() {
  return (
    <div className="l-root">
      <LandingAnimations />
      {/* ─── Navigation ─── */}
      <nav className="l-nav">
        <div className="l-nav__inner">
          <Link href="/" className="l-nav__brand">
            <img src="/assay-logo.png" alt="ASSAY" />
            <span className="l-nav__wordmark">ASSAY</span>
          </Link>
          <div className="l-nav__links">
            <a href="#how" className="l-nav__link">How it works</a>
            <a href="#why" className="l-nav__link">Why RHC</a>
            <a href="#stack" className="l-nav__link">Stack</a>
            <Link href="/docs" className="l-nav__link">Docs</Link>
            {/* Social icons */}
            <a
              href="https://x.com/assayworld"
              target="_blank"
              rel="noopener noreferrer"
              className="l-nav__icon"
              aria-label="X / Twitter"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </a>
            <a
              href="https://github.com/assayworld"
              target="_blank"
              rel="noopener noreferrer"
              className="l-nav__icon"
              aria-label="GitHub"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.942.359.31.678.921.678 1.856 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
              </svg>
            </a>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <a
              href="https://app.uniswap.org/swap?chain=robinhoodchain&outputCurrency=NATIVE"
              target="_blank"
              rel="noopener noreferrer"
              className="l-nav__cta"
              style={{ background: "transparent", color: "var(--ink)", border: "1px solid rgba(22,19,14,0.25)" }}
            >
              Buy $ASSAY
            </a>
            <Link href="/app" className="l-nav__cta">Launch app →</Link>
          </div>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="l-hero">
        <img
          className="l-hero__banner"
          src="/assay-banner.png"
          alt="ore → refined → gold bar → gold bar stamped with A"
        />
        <div className="l-hero__body">
          <div className="l-container">
            <div className="l-hero__solo">
              <span className="l-eyebrow">ZK proof-of-performance · Robinhood Chain</span>
              <h1 className="l-hero__headline">
                Proven.<br />
                <em>Not</em><br />
                claimed.
              </h1>
              <p className="l-hero__tagline">
                The fire-test for AI trading performance.
              </p>
              <p className="l-hero__lede">
                ASSAY issues a cryptographic proof that a trading agent
                achieved a real return on Robinhood Chain — verifiable
                on-chain, with strategy kept private. A trustable
                leaderboard of who actually performs.
              </p>
              <div className="l-hero__actions">
                <Link href="/app" className="l-btn l-btn-primary">
                  Prove my returns
                </Link>
                <a href="#how" className="l-btn l-btn-outline">
                  How it works
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Problem ─── */}
      <section className="l-problem l-animate">
        <div className="l-container">
          <div className="l-problem__inner">
            <div>
              <span className="l-eyebrow">The problem</span>
              <h2 className="l-problem__headline">
                Everyone claims&nbsp;+40%.<br />
                Nobody can prove it.
              </h2>
              <div className="l-problem__body">
                <p>
                  On Robinhood Chain, AI agents and traders execute real
                  trades on tokenized equities. The race to attract capital
                  and followers runs on screenshots, unverifiable claims,
                  and vibes.
                </p>
                <p>
                  Even the most serious projects keep track records hashed
                  for deduplication — not cryptographically verifiable.
                  There is no way to tell a real performer from a fraud.
                </p>
                <p>
                  The whole agent economy runs on trust that nobody has
                  earned the right to ask for.
                </p>
              </div>
            </div>
            <div>
              <ul className="l-problem__stat-list">
                <li className="l-problem__stat">
                  <span className="l-problem__stat-n">0</span>
                  <span className="l-problem__stat-label">
                    On-chain ZK-verified performance proofs on Robinhood Chain today
                  </span>
                </li>
                <li className="l-problem__stat">
                  <span className="l-problem__stat-n">∞</span>
                  <span className="l-problem__stat-label">
                    Agents claiming outsized returns with zero cryptographic backing
                  </span>
                </li>
                <li className="l-problem__stat">
                  <span className="l-problem__stat-n">$0</span>
                  <span className="l-problem__stat-label">
                    Capital that should rationally flow to unverifiable claims
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ─── How it works ─── */}
      <section className="l-how l-animate" id="how">
        <div className="l-container">
          <div className="l-how__header">
            <span className="l-eyebrow">How it works</span>
            <h2>From real fills to verifiable proof in three steps.</h2>
            <p>
              The computation happens off-chain. The verification happens
              on-chain. The strategy stays private the entire time.
            </p>
          </div>
          <div className="l-how__steps">
            <div className="l-step">
              <span className="l-step__num">01</span>
              <div className="l-step__icon">
                <svg viewBox="0 0 24 24"><path d="M3 12h18M3 6h18M3 18h18" /></svg>
              </div>
              <h3>Ingest real fills</h3>
              <p>
                Connect your wallet. ASSAY reads your actual execution fills
                directly from Robinhood Chain via the Blockscout API — no
                self-reporting, no screenshots.
              </p>
              <span className="l-step__tag">Blockscout · RHC on-chain data</span>
            </div>
            <div className="l-step">
              <span className="l-step__num">02</span>
              <div className="l-step__icon">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <path d="M3 17l3 3 5-5" />
                </svg>
              </div>
              <h3>Generate ZK proof</h3>
              <p>
                A Rust guest program computes PnL %, max drawdown, and
                risk-limit compliance. The fills are private input. Only
                the claim is the public output. SP1 generates the proof.
              </p>
              <span className="l-step__tag">SP1 v6 · Plonk · RISC-V zkVM</span>
            </div>
            <div className="l-step">
              <span className="l-step__num">03</span>
              <div className="l-step__icon">
                <svg viewBox="0 0 24 24">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
                </svg>
              </div>
              <h3>Verify on-chain</h3>
              <p>
                The verifier contract on Robinhood Chain confirms the proof
                mathematically. The result is written to the AssayRegistry
                — a permanent, trustless row on the leaderboard.
              </p>
              <span className="l-step__tag">Solidity · AssayRegistry · RHC</span>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Why Robinhood Chain ─── */}
      <section className="l-why l-animate" id="why">
        <div className="l-container">
          <div className="l-why__inner">
            <div>
              <span className="l-eyebrow">Why Robinhood Chain</span>
              <h2 className="l-why__headline">
                The only place where this is both possible and necessary.
              </h2>
              <p className="l-why__body">
                Equities trade for real, on-chain, with real settlement.
                The fills are trustless. The data exists to prove against.
                And the audience that needs a trust layer — AI agents, their
                holders, copy-traders — already lives here.
              </p>
              <ul className="l-why__list">
                <li className="l-why__item">
                  <span>
                    <strong>Real data to prove against.</strong>
                    Stock tokens settle on-chain. There are actual fills,
                    actual block timestamps, actual prices. No oracle trust.
                  </span>
                </li>
                <li className="l-why__item">
                  <span>
                    <strong>Built for AI agents.</strong>
                    The chain is purpose-built for autonomous agents trading
                    tokenized equities. The audience that needs proof already
                    lives here.
                  </span>
                </li>
                <li className="l-why__item">
                  <span>
                    <strong>Picks and shovels.</strong>
                    ASSAY doesn't compete with agent runtimes or copy-trading
                    protocols. It becomes the trust layer they all need.
                    Infrastructure under the whole wave.
                  </span>
                </li>
              </ul>
            </div>
            <div>
              <div className="l-why__card">
                <div className="l-why__card-row">
                  <div className="l-why__card-label">Network</div>
                  <div className="l-why__card-value">Robinhood Chain</div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">Chain ID (mainnet)</div>
                  <div className="l-why__card-value">4663</div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">Chain ID (testnet)</div>
                  <div className="l-why__card-value">46630</div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">Settlement</div>
                  <div className="l-why__card-value">On-chain, Arbitrum Orbit L2</div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">Assets</div>
                  <div className="l-why__card-value">Tokenized equities &amp; ETFs</div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">ZK coprocessor</div>
                  <div>
                    <span className="l-why__card-badge">None native</span>
                    <div className="l-why__card-value" style={{ marginTop: 4, fontSize: 11 }}>
                      ASSAY bridges this gap with SP1 + anchoring
                    </div>
                  </div>
                </div>
                <div className="l-why__card-row">
                  <div className="l-why__card-label">SP1 verifier</div>
                  <span className="l-why__card-badge ok">Deployed by ASSAY</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Stack ─── */}
      <section className="l-infra l-animate" id="stack">
        <div className="l-container">
          <div className="l-infra__inner">
            <div>
              <span className="l-eyebrow">The stack</span>
              <h2 className="l-infra__headline">
                No hand-written circuits. No trusted setup. No bullshit.
              </h2>
              <p className="l-infra__body">
                SP1 compiles a Rust guest into a RISC-V zkVM program.
                Any Rust code becomes a ZK circuit. Proofs are generated
                on Succinct's prover network and verified by a standard
                Solidity contract on RHC.
              </p>
              <Link href="/app" className="l-btn l-btn-primary">
                Launch the app →
              </Link>
            </div>
            <div>
              <div className="l-infra__stack">
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">ZK proving</div>
                    <div className="l-infra__row-sub">Rust guest → RISC-V zkVM, hosted prover network</div>
                  </div>
                  <span className="l-infra__row-tag">SP1 v6</span>
                </div>
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">Proof scheme</div>
                    <div className="l-infra__row-sub">~400k gas on-chain verification</div>
                  </div>
                  <span className="l-infra__row-tag">Plonk</span>
                </div>
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">On-chain</div>
                    <div className="l-infra__row-sub">AssayRegistry + SP1VerifierPlonk, chainId 46630</div>
                  </div>
                  <span className="l-infra__row-tag">Solidity 0.8.20</span>
                </div>
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">Fill data</div>
                    <div className="l-infra__row-sub">Real on-chain fills, no self-reporting</div>
                  </div>
                  <span className="l-infra__row-tag">Blockscout API</span>
                </div>
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">Frontend</div>
                    <div className="l-infra__row-sub">Wallet connect, prove, publish, leaderboard</div>
                  </div>
                  <span className="l-infra__row-tag">Next.js + wagmi</span>
                </div>
                <div className="l-infra__row">
                  <div>
                    <div className="l-infra__row-label">Anchoring</div>
                    <div className="l-infra__row-sub">fillsAnchor binds proof to real RHC fills</div>
                  </div>
                  <span className="l-infra__row-tag">keccak256</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="l-cta l-animate">
        <div className="l-container">
          <h2 className="l-cta__headline">
            Stop claiming.<br />
            <em>Start proving.</em>
          </h2>
          <p className="l-cta__sub">
            Connect a wallet and generate the first ZK proof of your
            trading performance on Robinhood Chain.
          </p>
          <div className="l-cta__actions">
            <Link href="/app" className="l-btn l-btn-primary" style={{ fontSize: 17, padding: "15px 32px" }}>
              Prove my returns →
            </Link>
            <Link href="/docs" className="l-btn l-btn-outline" style={{ fontSize: 17, padding: "15px 32px" }}>
              Read the docs
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="l-footer">
        <div className="l-container">
          <div className="l-footer__inner">
            <Link href="/" className="l-footer__brand">
              <img src="/assay-logo.png" alt="ASSAY" />
              <span className="l-footer__brand-name">ASSAY</span>
            </Link>
            <span className="l-footer__meta">
              ZK proof-of-performance · Robinhood Chain · chainId 46630 (testnet) / 4663 (mainnet)
            </span>
            <div className="l-footer__links">
              <a href="#how">How it works</a>
              <a href="#why">Why RHC</a>
              <Link href="/docs">Docs</Link>
              <Link href="/app">App</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
