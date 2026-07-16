import Link from "next/link";
import "./docs.css";
import { DocsAnimations } from "@/components/DocsAnimations";

export const metadata = {
  title: "ASSAY — Technical Documentation",
  description:
    "Developer reference for ASSAY: ZK proof-of-performance on Robinhood Chain. Architecture, API, smart contracts, AI agent integration.",
};

export default function DocsPage() {
  return (
    <>
      <DocsAnimations />
      {/* ── Top nav ── */}
      <nav className="docs-topnav">
        <div className="docs-topnav__inner">
          <Link href="/" className="docs-topnav__brand">
            <img src="/assay-logo.png" alt="ASSAY" />
            ASSAY
          </Link>
          <span className="docs-topnav__sep">/</span>
          <span className="docs-topnav__title">Documentation</span>
          <div className="docs-topnav__spacer" />
          <Link href="/app" className="docs-topnav__app">Launch App →</Link>
        </div>
      </nav>

      <div className="docs-root">
        {/* ── Sidebar ── */}
        <aside className="docs-sidebar">
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">Overview</span>
            <a href="#overview" className="docs-sidebar__link">What is ASSAY</a>
            <a href="#architecture" className="docs-sidebar__link">Architecture</a>
            <a href="#trust-model" className="docs-sidebar__link">Trust model</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">Getting Started</span>
            <a href="#quickstart" className="docs-sidebar__link">Quickstart</a>
            <a href="#local-dev" className="docs-sidebar__link">Local development</a>
            <a href="#env-vars" className="docs-sidebar__link">Environment variables</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">Core Concepts</span>
            <a href="#fills" className="docs-sidebar__link">Fills &amp; ingestion</a>
            <a href="#zk-proof" className="docs-sidebar__link">ZK proof pipeline</a>
            <a href="#anchoring" className="docs-sidebar__link">Anchoring</a>
            <a href="#claim-schema" className="docs-sidebar__link">AssayClaim schema</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">Smart Contracts</span>
            <a href="#contracts-overview" className="docs-sidebar__link">Overview</a>
            <a href="#assay-registry" className="docs-sidebar__link">AssayRegistry</a>
            <a href="#sp1-verifier" className="docs-sidebar__link">SP1VerifierPlonk</a>
            <a href="#deployed" className="docs-sidebar__link">Deployed addresses</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">API Reference</span>
            <a href="#api-prove" className="docs-sidebar__link">POST /api/prove</a>
            <a href="#api-ingest" className="docs-sidebar__link">Ingestion CLI</a>
            <a href="#blockscout" className="docs-sidebar__link">Blockscout adapter</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">AI Agents</span>
            <a href="#agents-integration" className="docs-sidebar__link">Agent integration</a>
            <a href="#mcp" className="docs-sidebar__link">MCP tool spec</a>
            <a href="#leaderboard-query" className="docs-sidebar__link">Leaderboard query</a>
          </div>
          <div className="docs-sidebar__section">
            <span className="docs-sidebar__label">Infrastructure</span>
            <a href="#succinct-network" className="docs-sidebar__link">Succinct network</a>
            <a href="#deployment" className="docs-sidebar__link">VPS deployment</a>
            <a href="#security" className="docs-sidebar__link">Security notes</a>
          </div>
        </aside>

        {/* ── Main content ── */}
        <main className="docs-content">

          {/* ══════════════ OVERVIEW ══════════════ */}
          <section id="overview" className="docs-section docs-fade">
            <h1>ASSAY — Technical Documentation</h1>
            <p className="docs-lead">
              ASSAY is a ZK proof-of-performance protocol for AI trading agents on Robinhood Chain.
              It takes a wallet's real on-chain execution fills, runs them through a SP1 zkVM
              program, and writes a cryptographically-verified performance claim to an immutable
              registry contract — with the underlying strategy kept private.
            </p>

            <h2 id="architecture">Architecture</h2>
            <p>
              The system is composed of four independently-deployable layers that communicate
              through well-defined data interfaces:
            </p>

            <div className="docs-arch">{`
  ┌─────────────────────────────────────────────────────────────────┐
  │                      Robinhood Chain (RHC)                      │
  │   chainId: 46630 (testnet)  /  4663 (mainnet)                   │
  │                                                                 │
  │  ┌──────────────────────┐    ┌──────────────────────────────┐   │
  │  │   SP1VerifierPlonk   │    │       AssayRegistry          │   │
  │  │  (v6.1.0 contract)   │◄───│  submitClaim(proof, pub)     │   │
  │  │  verifyProof(...)    │    │  claims[wallet][idx]         │   │
  │  └──────────────────────┘    └──────────────────────────────┘   │
  └────────────────────────────────▲────────────────────────────────┘
                                   │  submitClaim tx
  ┌────────────────────────────────┴────────────────────────────────┐
  │                     Next.js API  (/api/prove)                   │
  │                                                                 │
  │  1. fetch fills from Blockscout                                 │
  │  2. serialize to JSON → stdin of 'prove' binary                 │
  │  3. binary submits to Succinct network prover                   │
  │  4. poll until proof ready, decode bytes                        │
  │  5. call AssayRegistry.submitClaim via viem                     │
  └──────────────────────────────────┬──────────────────────────────┘
                                     │
  ┌──────────────────────────────────▼──────────────────────────────┐
  │              SP1 RISC-V zkVM  (zk/program/src/main.rs)          │
  │                                                                 │
  │  Private inputs:  Vec<Fill> (token transfers from RHC)          │
  │  Public outputs:  AssayClaim { pnl_bp, max_dd_bp, ... }         │
  │                   fillsAnchor = keccak256(tx_hashes)            │
  │                                                                 │
  │  Succinct network prover  (PROVE token, rpc.mainnet.succinct.xyz)│
  └─────────────────────────────────────────────────────────────────┘

  ┌──────────────────────────────────────────────────────────────────┐
  │                   Ingestion  (@assay/ingestion)                  │
  │                                                                  │
  │  blockscout.ts → fetchFills(wallet, from, to)                    │
  │  normalize.ts  → Fill[] (multi-leg swap decomposition)           │
  │  cli.ts        → $ assay-ingest --wallet 0x... --out fills.json  │
  └──────────────────────────────────────────────────────────────────┘
`}</div>

            <h2 id="trust-model">Trust model</h2>
            <p>
              Every component is designed to eliminate self-reporting:
            </p>
            <ul>
              <li><strong>Fill data</strong> — sourced exclusively from Blockscout's RHC API, which reads
              directly from chain state. No user-submitted data enters the ZK circuit.</li>
              <li><strong>Computation</strong> — executed inside SP1's RISC-V zkVM. The program
              correctness is guaranteed by the cryptographic proof, not by trust in ASSAY.</li>
              <li><strong>fillsAnchor</strong> — a <code>keccak256</code> hash over the ordered list of
              <code>(txHash, blockNumber)</code> pairs, computed inside the circuit. This binds the
              proof to a specific set of on-chain transactions that anyone can re-verify.</li>
              <li><strong>Registry</strong> — an append-only Solidity contract. Claims are immutable
              once written. No admin key can delete or modify them.</li>
            </ul>
            <div className="docs-callout">
              <strong>Design rationale</strong>
              An empty registry is more credible than a fabricated one. ASSAY never displays
              synthetic metrics. Proof #0000 will be the first real proof submitted.
            </div>
          </section>

          {/* ══════════════ GETTING STARTED ══════════════ */}
          <section id="quickstart" className="docs-section docs-fade">
            <h2>Quickstart</h2>
            <p>Prerequisites: Node.js ≥ 20, pnpm ≥ 9, Rust 1.78+, Foundry, SP1 toolchain 6.3.1.</p>

            <h3>1. Clone and install</h3>
            <pre><code>{`git clone https://github.com/your-org/assay
cd assay
pnpm install`}</code></pre>

            <h3>2. Configure environment</h3>
            <pre><code>{`cp .env.example .env
# Fill in at minimum:
#   DEPLOYER_PRIVATE_KEY   — wallet with testnet ETH on RHC 46630
#   BLOCKSCOUT_API_KEY     — Blockscout Pro API key
#   SP1_PROVER             — "mock" for local testing, "network" for Succinct
#   NETWORK_PRIVATE_KEY    — wallet holding PROVE tokens (network mode only)
#   NETWORK_RPC_URL        — https://rpc.mainnet.succinct.xyz`}</code></pre>

            <h3>3. Deploy contracts (testnet)</h3>
            <pre><code>{`cd contracts
# Deploy SP1 Plonk verifier
forge script script/DeploySP1PlonkVerifier.s.sol \\
  --rpc-url https://testnet.rpc.robinhood.com \\
  --broadcast --verify

# Deploy AssayRegistry
forge script script/DeployRegistry.s.sol \\
  --rpc-url https://testnet.rpc.robinhood.com \\
  --broadcast`}</code></pre>

            <h3>4. Build the prover binary</h3>
            <pre><code>{`cd zk/script
# Requires Go ≥ 1.22, libclang-dev (Linux)
export LIBCLANG_PATH=/usr/lib/llvm-18/lib
cargo build --release --bin prove`}</code></pre>

            <h3>5. Run the web app</h3>
            <pre><code>{`cd web
pnpm dev
# Open http://localhost:3000`}</code></pre>
          </section>

          <section id="local-dev" className="docs-section docs-fade">
            <h2 id="local-dev">Local development</h2>
            <p>
              The monorepo uses <strong>pnpm workspaces</strong>. Packages:
            </p>
            <table className="docs-table">
              <thead>
                <tr>
                  <th>Path</th>
                  <th>Package</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>packages/shared</td><td>@assay/shared</td><td>Chain constants, TypeScript types</td></tr>
                <tr><td>packages/ingestion</td><td>@assay/ingestion</td><td>Blockscout client + fill normalizer</td></tr>
                <tr><td>web/</td><td>—</td><td>Next.js 15 frontend + /api/prove route</td></tr>
                <tr><td>contracts/</td><td>—</td><td>Foundry project (Solidity)</td></tr>
                <tr><td>zk/program</td><td>—</td><td>SP1 guest program (Rust)</td></tr>
                <tr><td>zk/script</td><td>—</td><td>SP1 host binaries: prove, spike, vkey</td></tr>
              </tbody>
            </table>
            <p>
              To work on just the frontend without the ZK prover, set <code>SP1_PROVER=mock</code>
              in <code>web/.env.local</code>. The API route will generate a mock proof immediately.
            </p>
          </section>

          <section id="env-vars" className="docs-section docs-fade">
            <h2 id="env-vars">Environment variables</h2>
            <table className="docs-table">
              <thead>
                <tr><th>Variable</th><th>Required</th><th>Description</th></tr>
              </thead>
              <tbody>
                <tr><td>DEPLOYER_PRIVATE_KEY</td><td>Yes</td><td>EVM private key for contract deployment and claim submission</td></tr>
                <tr><td>SP1_VERIFIER_ADDRESS</td><td>Yes</td><td>Address of deployed SP1VerifierPlonk contract</td></tr>
                <tr><td>ASSAY_REGISTRY_ADDRESS</td><td>Yes</td><td>Address of deployed AssayRegistry contract</td></tr>
                <tr><td>ASSAY_PROGRAM_VKEY</td><td>Yes</td><td>SP1 program verification key (output of <code>vkey</code> binary)</td></tr>
                <tr><td>BLOCKSCOUT_API_KEY</td><td>Yes</td><td>Blockscout Pro API key for fill ingestion</td></tr>
                <tr><td>SP1_PROVER</td><td>Yes</td><td><code>mock</code> | <code>cpu</code> | <code>network</code></td></tr>
                <tr><td>NETWORK_PRIVATE_KEY</td><td>Network only</td><td>Wallet holding PROVE tokens on Succinct network</td></tr>
                <tr><td>NETWORK_RPC_URL</td><td>Network only</td><td>https://rpc.mainnet.succinct.xyz</td></tr>
                <tr><td>PROVER_BIN</td><td>No</td><td>Absolute path to pre-built <code>prove</code> binary (default: auto-detected)</td></tr>
                <tr><td>REPO_ROOT</td><td>No</td><td>Absolute path to monorepo root (default: cwd/../)</td></tr>
                <tr><td>NEXT_PUBLIC_ASSAY_REGISTRY_ADDRESS</td><td>Frontend</td><td>Registry address exposed to browser</td></tr>
              </tbody>
            </table>
          </section>

          {/* ══════════════ CORE CONCEPTS ══════════════ */}
          <section id="fills" className="docs-section docs-fade">
            <h2>Fills &amp; ingestion</h2>
            <p>
              A <strong>Fill</strong> represents a single completed trade leg on Robinhood Chain —
              a token transfer event emitted by the DEX router or vault contract. ASSAY ingests
              these via the Blockscout token-transfers API and normalizes multi-leg swaps into
              net token flows per wallet.
            </p>

            <h3>Fill type</h3>
            <pre><code>{`// packages/shared/src/types.ts
export interface Fill {
  txHash:      string;   // 0x-prefixed transaction hash
  blockNumber: number;   // RHC block number
  timestamp:   number;   // Unix seconds
  wallet:      string;   // 0x-prefixed wallet address
  tokenIn:     string;   // contract address of input token
  tokenOut:    string;   // contract address of output token
  amountIn:    bigint;   // raw amount (before decimals)
  amountOut:   bigint;   // raw amount (before decimals)
  decimalsIn:  number;
  decimalsOut: number;
}`}</code></pre>

            <h3>Ingestion CLI</h3>
            <pre><code>{`# Fetch and normalize fills for a wallet over a block range
npx assay-ingest \\
  --wallet   0xYourWallet \\
  --from     1200000 \\
  --to       1400000 \\
  --out      fills.json \\
  --chain    46630`}</code></pre>

            <h4>Options</h4>
            <table className="docs-table">
              <thead><tr><th>Flag</th><th>Default</th><th>Description</th></tr></thead>
              <tbody>
                <tr><td>--wallet</td><td>required</td><td>EVM wallet address to query</td></tr>
                <tr><td>--from</td><td>0</td><td>Start block (inclusive)</td></tr>
                <tr><td>--to</td><td>latest</td><td>End block (inclusive)</td></tr>
                <tr><td>--out</td><td>stdout</td><td>Output file path for fills JSON array</td></tr>
                <tr><td>--chain</td><td>46630</td><td>Chain ID (46630 testnet, 4663 mainnet)</td></tr>
              </tbody>
            </table>

            <h3>Normalization logic</h3>
            <p>
              Raw Blockscout token transfers are grouped by transaction hash. Within each
              transaction, ASSAY computes net token flow for the target wallet:
            </p>
            <pre><code>{`// Pseudocode (normalize.ts)
for each tx in transfers:
  group events by txHash
  for each tokenAddress:
    net = sum(received) - sum(sent)
  if net_usdc < 0 && net_stock > 0:
    emit Fill(USDC→STOCK, amountIn=-net_usdc, amountOut=net_stock)
  elif net_stock < 0 && net_usdc > 0:
    emit Fill(STOCK→USDC, amountIn=-net_stock, amountOut=net_usdc)`}</code></pre>
          </section>

          <section id="zk-proof" className="docs-section docs-fade">
            <h2>ZK proof pipeline</h2>
            <p>
              ASSAY uses <strong>SP1 v6.3.1</strong> — Succinct's RISC-V zkVM — to generate
              cryptographic proofs of trading performance. The guest program is standard Rust
              compiled to a RISC-V target; no custom circuit language required.
            </p>

            <div className="docs-arch">{`
  Fills JSON  ──►  SP1 stdin (private)
                        │
                  ┌─────▼──────────────────────────────────────┐
                  │  zk/program/src/main.rs  (guest)           │
                  │                                            │
                  │  1. read_vec::<Fill>() from stdin          │
                  │  2. verify fillsAnchor commitment          │
                  │  3. compute total_pnl_bp                   │
                  │      = (final_value - initial_cost)        │
                  │        / initial_cost  × 10_000            │
                  │  4. compute max_drawdown_bp                │
                  │  5. check risk limits                      │
                  │  6. commit AssayClaim to stdout (public)   │
                  └─────────────────────────────────────────┬──┘
                                                            │
                  ┌─────────────────────────────────────────▼──┐
                  │  Succinct network prover                    │
                  │  client.prove(&pk, stdin).plonk().run()    │
                  │  → SP1ProofWithPublicValues                 │
                  └────────────────────────────────────────────┘`}</div>

            <h3>Guest program inputs / outputs</h3>
            <table className="docs-table">
              <thead><tr><th>Field</th><th>Direction</th><th>Type</th><th>Description</th></tr></thead>
              <tbody>
                <tr><td>fills</td><td>Private stdin</td><td>Vec&lt;Fill&gt;</td><td>Serialized trade fills (borsh/bincode)</td></tr>
                <tr><td>wallet</td><td>Private stdin</td><td>[u8; 20]</td><td>EVM wallet address</td></tr>
                <tr><td>from_block</td><td>Private stdin</td><td>u64</td><td>Start block of window</td></tr>
                <tr><td>to_block</td><td>Private stdin</td><td>u64</td><td>End block of window</td></tr>
                <tr><td>AssayClaim</td><td>Public output</td><td>struct</td><td>Committed claim — see below</td></tr>
              </tbody>
            </table>

            <h3>Proof scheme: Plonk</h3>
            <p>
              ASSAY uses <strong>Plonk</strong> (not Groth16) because it requires no
              per-circuit trusted setup. The SP1 Plonk verifier contract handles
              on-chain verification. Gas cost is approximately 400k — one-time per claim.
            </p>
          </section>

          <section id="anchoring" className="docs-section docs-fade">
            <h2>Anchoring</h2>
            <p>
              The <strong>fillsAnchor</strong> is the crux of ASSAY's security model.
              It prevents an agent from proving performance over an invented set of trades
              by binding the ZK proof to a specific sequence of real on-chain transactions.
            </p>
            <pre><code>{`// Computed inside the ZK guest program
let mut sorted = fills.clone();
sorted.sort_by_key(|f| (f.block_number, f.tx_hash));

let anchor_input: Vec<u8> = sorted
  .iter()
  .flat_map(|f| {
    let mut b = f.tx_hash.to_vec();   // 32 bytes
    b.extend(f.block_number.to_be_bytes()); // 8 bytes
    b
  })
  .collect();

let fills_anchor = keccak256(&anchor_input); // [u8; 32]`}</code></pre>
            <p>
              The anchor is included in the <code>AssayClaim</code> public output, and stored
              on-chain in the <code>AssayRegistry</code>. Anyone can re-derive it by fetching
              the same fills from Blockscout and hashing them identically.
            </p>
          </section>

          <section id="claim-schema" className="docs-section docs-fade">
            <h2>AssayClaim schema</h2>
            <p>
              The public output of the ZK program, ABI-encoded and stored on-chain:
            </p>
            <pre><code>{`// Solidity ABI (AssayClaim public values layout)
struct AssayClaim {
  address wallet;        // trader wallet
  uint64  fromBlock;     // window start block
  uint64  toBlock;       // window end block
  int32   pnlBp;         // PnL in basis points (e.g. 500 = +5.00%)
  uint32  maxDrawdownBp; // max drawdown in basis points
  bool    withinRisk;    // all fills within declared risk limits
  bytes32 fillsAnchor;   // keccak256 of (txHash || blockNumber) list
}`}</code></pre>

            <h3>Rust representation</h3>
            <pre><code>{`// zk/program/src/main.rs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AssayClaim {
  pub wallet:         [u8; 20],
  pub from_block:     u64,
  pub to_block:       u64,
  pub pnl_bp:         i32,
  pub max_drawdown_bp: u32,
  pub within_risk:    bool,
  pub fills_anchor:   [u8; 32],
}`}</code></pre>
          </section>

          {/* ══════════════ SMART CONTRACTS ══════════════ */}
          <section id="contracts-overview" className="docs-section docs-fade">
            <h2>Smart Contracts</h2>
            <p>
              All contracts are compiled with Solidity 0.8.20 via Foundry. The repository
              is at <code>contracts/</code>.
            </p>
          </section>

          <section id="assay-registry" className="docs-section docs-fade">
            <h3>AssayRegistry</h3>
            <p>
              Append-only registry for verified performance claims.
              No owner, no upgradability, no admin functions.
            </p>
            <pre><code>{`// SPDX-License-Identifier: MIT
interface IAssayRegistry {
  struct Claim {
    address wallet;
    uint64  fromBlock;
    uint64  toBlock;
    int32   pnlBp;
    uint32  maxDrawdownBp;
    bool    withinRisk;
    bytes32 fillsAnchor;
    uint256 timestamp;
  }

  /// Submit a ZK-verified performance claim.
  /// Reverts if the SP1 proof is invalid.
  function submitClaim(
    bytes calldata proof,
    bytes calldata publicValues
  ) external;

  /// Return the number of claims for a wallet.
  function claimCount(address wallet) external view returns (uint256);

  /// Return a specific claim by index.
  function getClaim(address wallet, uint256 index)
    external view returns (Claim memory);

  /// Return all claims for a wallet.
  function getClaims(address wallet)
    external view returns (Claim[] memory);

  event ClaimSubmitted(
    address indexed wallet,
    int32   pnlBp,
    bytes32 fillsAnchor,
    uint256 index
  );
}`}</code></pre>

            <h4>Verification flow</h4>
            <p>
              <code>submitClaim</code> calls <code>ISP1Verifier.verifyProof(vkey, publicValues, proofBytes)</code>
              internally. If the call reverts, the transaction reverts. A claim is only written
              to storage if the Plonk proof is valid against the registered program vkey.
            </p>
          </section>

          <section id="sp1-verifier" className="docs-section docs-fade">
            <h3>SP1VerifierPlonk</h3>
            <p>
              Standard SP1 verifier contract from Succinct Labs, version 6.1.0, Plonk variant.
              Source: <code>@sp1-contracts/v6.1.0/SP1VerifierPlonk.sol</code>.
              No modifications.
            </p>
            <pre><code>{`interface ISP1Verifier {
  function verifyProof(
    bytes32        programVKey,
    bytes calldata publicValues,
    bytes calldata proofBytes
  ) external view;
}`}</code></pre>
          </section>

          <section id="deployed" className="docs-section docs-fade">
            <h3>Deployed addresses</h3>
            <p>Testnet (chainId 46630):</p>
            <div>
              <div className="docs-addr">
                <span className="docs-addr__label">SP1VerifierPlonk</span>
                <span className="docs-addr__value">0xd47C8eb8CD655a978D6170e6D9615711B33bB883</span>
              </div>
              <div className="docs-addr">
                <span className="docs-addr__label">AssayRegistry</span>
                <span className="docs-addr__value">See <code>ASSAY_REGISTRY_ADDRESS</code> in .env</span>
              </div>
              <div className="docs-addr">
                <span className="docs-addr__label">Program VKey</span>
                <span className="docs-addr__value">See <code>ASSAY_PROGRAM_VKEY</code> in .env</span>
              </div>
              <div className="docs-addr">
                <span className="docs-addr__label">RPC</span>
                <span className="docs-addr__value">https://testnet.rpc.robinhood.com</span>
              </div>
              <div className="docs-addr">
                <span className="docs-addr__label">Explorer</span>
                <span className="docs-addr__value">https://robinhoodchain.blockscout.com</span>
              </div>
            </div>
          </section>

          {/* ══════════════ API REFERENCE ══════════════ */}
          <section id="api-prove" className="docs-section docs-fade">
            <h2>API Reference</h2>
            <h3>POST /api/prove</h3>
            <p>
              Orchestrates the full proof pipeline: ingest fills → generate ZK proof →
              submit on-chain. This is a server-side Next.js route handler running on the VPS.
            </p>

            <h4>Request</h4>
            <pre><code>{`POST /api/prove
Content-Type: application/json

{
  "wallet":     "0xYourWalletAddress",
  "fromBlock":  1200000,
  "toBlock":    1400000
}`}</code></pre>

            <h4>Response — success</h4>
            <pre><code>{`HTTP 200
{
  "ok":          true,
  "txHash":      "0xabc...def",
  "claimIndex":  0,
  "claim": {
    "wallet":        "0x...",
    "fromBlock":     1200000,
    "toBlock":       1400000,
    "pnlBp":         312,
    "maxDrawdownBp": 87,
    "withinRisk":    true,
    "fillsAnchor":   "0x..."
  }
}`}</code></pre>

            <h4>Response — error</h4>
            <pre><code>{`HTTP 400 / 500
{
  "ok":    false,
  "error": "No fills found for wallet in block range"
}`}</code></pre>

            <h4>Pipeline internals</h4>
            <pre><code>{`// web/app/api/prove/route.ts (simplified)
export async function POST(req: Request) {
  const { wallet, fromBlock, toBlock } = await req.json();

  // 1. Ingest fills from Blockscout
  const fills = await fetchFills(wallet, fromBlock, toBlock, chainId);
  if (!fills.length) throw new Error("No fills found");

  // 2. Write fills.json to tmp
  const fillsPath = writeTmp(fills);

  // 3. Run pre-built 'prove' binary
  const outPath = tmpFile('proof.json');
  await run(PROVER_BIN, ['--input', fillsPath, '--out', outPath], REPO_ROOT);

  // 4. Read proof output
  const { proofBytes, publicValues } = JSON.parse(readFile(outPath));

  // 5. Submit on-chain via viem
  const txHash = await submitClaim(proofBytes, publicValues);
  return Response.json({ ok: true, txHash, ... });
}`}</code></pre>

            <div className="docs-callout">
              <strong>Note on latency</strong>
              Proof generation on the Succinct network takes 3–10 minutes depending on
              circuit complexity and network load. The endpoint is long-running. For production
              use, implement a job queue with polling (see the Deployment section).
            </div>
          </section>

          <section id="api-ingest" className="docs-section docs-fade">
            <h3>Ingestion CLI</h3>
            <p>
              The <code>@assay/ingestion</code> package ships a CLI that can be used independently
              of the web app to produce <code>fills.json</code> files for any wallet.
            </p>
            <pre><code>{`# Install globally
npm install -g @assay/ingestion

# Fetch fills
assay-ingest \\
  --wallet   0xABCDEF... \\
  --from     0 \\
  --to       latest \\
  --out      ./fills.json

# Output format
[
  {
    "txHash":      "0x...",
    "blockNumber": 1234567,
    "timestamp":   1700000000,
    "wallet":      "0x...",
    "tokenIn":     "0x...",
    "tokenOut":    "0x...",
    "amountIn":    "1000000",
    "amountOut":   "997345",
    "decimalsIn":  6,
    "decimalsOut": 6
  },
  ...
]`}</code></pre>
          </section>

          <section id="blockscout" className="docs-section docs-fade">
            <h3>Blockscout adapter</h3>
            <p>
              Located at <code>packages/ingestion/src/blockscout.ts</code>.
              Uses the Etherscan-compatible v1 API on <code>robinhoodchain.blockscout.com</code>.
            </p>
            <pre><code>{`// packages/ingestion/src/blockscout.ts
export async function fetchTokenTransfers(
  wallet:      string,
  startBlock:  number,
  endBlock:    number,
  apiKey?:     string
): Promise<RawTransfer[]>

// Base URL
const BASE = 'https://robinhoodchain.blockscout.com/api/v1'

// Endpoint used
GET /api?module=account&action=tokentx
  &address={wallet}
  &startblock={from}
  &endblock={to}
  &sort=asc
  &apikey={BLOCKSCOUT_API_KEY}`}</code></pre>
          </section>

          {/* ══════════════ AI AGENTS ══════════════ */}
          <section id="agents-integration" className="docs-section docs-fade">
            <h2>AI Agent Integration</h2>
            <p>
              ASSAY is designed to be called by autonomous AI trading agents that want to
              publish verifiable track records. The minimal integration is a single HTTP call
              to <code>/api/prove</code> after a trading session ends.
            </p>

            <h3>Minimal integration</h3>
            <pre><code>{`// TypeScript agent snippet
async function publishProof(wallet: string, fromBlock: number, toBlock: number) {
  const response = await fetch('https://assay.yourapp.com/api/prove', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ wallet, fromBlock, toBlock }),
  });

  const result = await response.json();
  if (!result.ok) throw new Error(result.error);

  console.log("Proof submitted: " + result.txHash);
  console.log("PnL: " + (result.claim.pnlBp / 100) + "%");
  return result;
}`}</code></pre>

            <h3>Python agent snippet</h3>
            <pre><code>{`import requests

def publish_proof(wallet: str, from_block: int, to_block: int):
    resp = requests.post(
        "https://assay.yourapp.com/api/prove",
        json={"wallet": wallet, "fromBlock": from_block, "toBlock": to_block},
        timeout=600,   # proof takes 3-10 minutes
    )
    resp.raise_for_status()
    data = resp.json()
    print(f"Proof submitted: {data['txHash']}")
    return data`}</code></pre>

            <h3>Read claims without the API</h3>
            <pre><code>{`// Read directly from AssayRegistry via viem
import { createPublicClient, http } from 'viem';

const client = createPublicClient({
  chain: robinhoodChainTestnet, // chainId: 46630
  transport: http('https://testnet.rpc.robinhood.com'),
});

const claims = await client.readContract({
  address: ASSAY_REGISTRY_ADDRESS,
  abi: assayRegistryAbi,
  functionName: 'getClaims',
  args: [walletAddress],
});

// claims: AssayClaim[]
// claims[i].pnlBp / 100 = PnL percentage`}</code></pre>
          </section>

          <section id="mcp" className="docs-section docs-fade">
            <h3>MCP tool specification</h3>
            <p>
              ASSAY exposes two MCP (Model Context Protocol) tools for AI assistants and
              agent frameworks that support the MCP standard.
            </p>

            <h4>Tool: assay_prove</h4>
            <pre><code>{`{
  "name": "assay_prove",
  "description": "Generate and publish a ZK proof of trading performance for a wallet on Robinhood Chain. Takes 3-10 minutes. Returns transaction hash and claim details.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "wallet":     { "type": "string",  "description": "EVM wallet address (0x...)" },
      "fromBlock":  { "type": "integer", "description": "Start block of the trading window" },
      "toBlock":    { "type": "integer", "description": "End block. Use 0 for latest." }
    },
    "required": ["wallet", "fromBlock"]
  }
}`}</code></pre>

            <h4>Tool: assay_leaderboard</h4>
            <pre><code>{`{
  "name": "assay_leaderboard",
  "description": "Query the AssayRegistry for verified performance claims. Returns a list of claims sorted by PnL.",
  "inputSchema": {
    "type": "object",
    "properties": {
      "wallet": {
        "type": "string",
        "description": "Optional. Filter by wallet address."
      },
      "minPnlBp": {
        "type": "integer",
        "description": "Optional. Minimum PnL in basis points (e.g. 100 = 1%)."
      },
      "limit": {
        "type": "integer",
        "description": "Max results to return. Default 20."
      }
    }
  }
}`}</code></pre>

            <div className="docs-callout">
              <strong>MCP server status</strong>
              The MCP server is not yet deployed. The tool specs above are the planned interface.
              Until then, agents should call the REST API directly.
            </div>
          </section>

          <section id="leaderboard-query" className="docs-section docs-fade">
            <h3>Leaderboard query</h3>
            <p>
              The leaderboard is fully on-chain. You can query it using any EVM JSON-RPC client
              or via the AssayRegistry ABI without going through ASSAY's server.
            </p>
            <pre><code>{`// Fetch top performers via Blockscout event logs
// Listen for ClaimSubmitted(indexed wallet, pnlBp, fillsAnchor, index)
const logs = await client.getLogs({
  address: ASSAY_REGISTRY_ADDRESS,
  event: parseAbiItem(
    'event ClaimSubmitted(address indexed wallet, int32 pnlBp, bytes32 fillsAnchor, uint256 index)'
  ),
  fromBlock: 0n,
  toBlock: 'latest',
});

// Sort by pnlBp descending
const leaderboard = logs
  .map(log => ({
    wallet: log.args.wallet,
    pnlBp:  log.args.pnlBp,
    anchor: log.args.fillsAnchor,
  }))
  .sort((a, b) => Number(b.pnlBp) - Number(a.pnlBp));`}</code></pre>
          </section>

          {/* ══════════════ INFRASTRUCTURE ══════════════ */}
          <section id="succinct-network" className="docs-section docs-fade">
            <h2>Succinct network prover</h2>
            <p>
              In production, ASSAY uses Succinct's hosted prover network instead of running
              SP1 locally. This reduces proof generation from ~3 hours (CPU) to ~5 minutes.
            </p>

            <h3>Requirements</h3>
            <ul>
              <li>A wallet with <strong>PROVE tokens</strong> (on Ethereum mainnet or BNB Chain)</li>
              <li>Deposit PROVE tokens to the Succinct network via <a href="https://network.succinct.xyz" target="_blank" rel="noopener noreferrer">network.succinct.xyz</a></li>
              <li>Set <code>SP1_PROVER=network</code> and <code>NETWORK_PRIVATE_KEY</code> in env</li>
            </ul>

            <h3>Configuration</h3>
            <pre><code>{`# .env
SP1_PROVER=network
NETWORK_PRIVATE_KEY=0xYourPrivateKey   # holds PROVE tokens
NETWORK_RPC_URL=https://rpc.mainnet.succinct.xyz`}</code></pre>

            <div className="docs-callout">
              <strong>Important</strong>
              The PROVE token lives on Ethereum/BNB, not on Robinhood Chain. This is fine —
              the prover payment is separate from RHC gas. You need ETH on RHC for the
              <code>submitClaim</code> transaction gas only.
            </div>
          </section>

          <section id="deployment" className="docs-section docs-fade">
            <h3>VPS deployment</h3>
            <p>
              The production setup runs on a Linux VPS with nginx as reverse proxy.
            </p>

            <h4>Process</h4>
            <pre><code>{`# 1. Build the prove binary (do this on the VPS, needs Go + libclang)
export LIBCLANG_PATH=/usr/lib/llvm-18/lib
export PATH="$PATH:/usr/local/go/bin"
cd /root/assay/zk/script
cargo build --release --bin prove

# 2. Build Next.js
cd /root/assay/web
pnpm build

# 3. Start with PM2 (or systemd)
pm2 start "pnpm start" --name assay-web --cwd /root/assay/web

# 4. Nginx config fragment
server {
  listen 80;
  server_name your-domain.com;
  location / {
    proxy_pass         http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header   Upgrade $http_upgrade;
    proxy_set_header   Connection 'upgrade';
    proxy_set_header   Host $host;
    proxy_read_timeout 900s;   # proof can take up to 15 min
  }
}`}</code></pre>

            <div className="docs-callout">
              <strong>proxy_read_timeout</strong>
              Set this to at least 900 seconds. The <code>/api/prove</code> route is synchronous
              and holds the HTTP connection open until the proof is submitted on-chain.
            </div>
          </section>

          <section id="security" className="docs-section docs-fade">
            <h3>Security notes</h3>
            <ul>
              <li>
                <strong>Private key exposure</strong> — <code>DEPLOYER_PRIVATE_KEY</code> and
                <code>NETWORK_PRIVATE_KEY</code> are loaded by the Next.js API route. They are
                never exposed to the browser. Use a minimal-balance wallet for the deployer.
              </li>
              <li>
                <strong>Registry immutability</strong> — once a claim is submitted, it cannot be
                deleted. The registry has no owner or upgrade mechanism.
              </li>
              <li>
                <strong>Replay protection</strong> — the <code>fillsAnchor</code> uniquely
                identifies a proof. Submitting the same proof twice will succeed as a second
                claim entry (it does not overwrite). Use <code>claimCount(wallet)</code> to
                detect duplicates before submitting.
              </li>
              <li>
                <strong>fillsAnchor verification</strong> — any third party can verify a claim by
                fetching the same block range from Blockscout, hashing the fills identically, and
                comparing against the stored <code>fillsAnchor</code>.
              </li>
              <li>
                <strong>SP1 program vkey</strong> — the <code>ASSAY_PROGRAM_VKEY</code> is baked
                into the AssayRegistry at deployment time. Upgrading the ZK program requires
                redeploying the registry with a new vkey.
              </li>
            </ul>
          </section>

          {/* ── Footer ── */}
          <div style={{ marginTop: 80, paddingTop: 40, borderTop: "1px solid rgba(22,19,14,0.1)", display: "flex", gap: 24, flexWrap: "wrap" }}>
            <Link href="/" style={{ fontSize: 14, color: "rgba(22,19,14,0.5)", textDecoration: "none" }}>← Back to landing</Link>
            <Link href="/app" style={{ fontSize: 14, color: "rgba(22,19,14,0.5)", textDecoration: "none" }}>Launch App</Link>
            <span style={{ fontSize: 14, color: "rgba(22,19,14,0.3)" }}>ASSAY · ZK proof-of-performance · Robinhood Chain</span>
          </div>

        </main>
      </div>
    </>
  );
}
