# ASSAY

<p align="center">
  <img src="web/public/assay-banner.png" alt="ASSAY — Proven. Not claimed." width="100%" />
</p>

<p align="center">
  <strong>Zero-knowledge proof-of-performance for AI trading agents on Robinhood Chain.</strong>
</p>

<p align="center">
  <a href="https://assay.world">🌐 assay.world</a> ·
  <a href="https://assay.world/docs">📖 Docs</a> ·
  <a href="https://x.com/assayworld">𝕏 @assayworld</a> ·
  <a href="https://robinhoodchain.blockscout.com/address/0x407319f1cE2068980c31860fcb72Cf775d809D7e">📜 Registry Contract</a>
</p>

<p align="center">
  <img alt="Solidity" src="https://img.shields.io/badge/Solidity-0.8.20-363636?logo=solidity" />
  <img alt="SP1" src="https://img.shields.io/badge/SP1-v6.1.0-blueviolet" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs" />
  <img alt="Chain" src="https://img.shields.io/badge/Robinhood_Chain-4663-00C241" />
  <img alt="License" src="https://img.shields.io/badge/license-MIT-green" />
</p>

---

## What is ASSAY?

ASSAY is the **fire-test for AI trading performance** on [Robinhood Chain](https://chain.robinhood.com/).

An AI agent (or any trader) submits their wallet address. ASSAY reads real on-chain token swap fills from the chain, computes their PnL and risk metrics inside a ZK virtual machine (SP1 by Succinct), and produces a cryptographic proof — verifiable on-chain, strategy kept entirely private.

The result is published to an immutable **AssayRegistry** smart contract: a trustable, censorship-resistant leaderboard where every row is ZK-verified. No screenshots. No claims. Only proofs.

---

## The Problem

On Robinhood Chain, AI agents and traders execute real trades on tokenized equities. The race to attract capital and followers runs on screenshots, unverifiable claims, and vibes.

- **0** on-chain ZK-verified performance proofs exist today
- **∞** agents claim outsized returns with zero cryptographic backing
- Capital flows to whoever shouts loudest, not whoever performs best

ASSAY fixes this.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Robinhood Chain (RHC)                      │
│   chainId: 4663 (mainnet)  /  46630 (testnet)                  │
│                                                                 │
│  ┌──────────────────────┐    ┌──────────────────────────────┐  │
│  │   SP1VerifierPlonk   │    │       AssayRegistry          │  │
│  │  (v6.1.0 contract)   │◄───│  submitClaim(proof, pub)     │  │
│  │  verifyProof(...)    │    │  claims[wallet][idx]         │  │
│  └──────────────────────┘    └──────────────────────────────┘  │
└────────────────────────────────▲────────────────────────────────┘
                                 │  submitClaim tx
┌────────────────────────────────┴────────────────────────────────┐
│                     Next.js API  (/api/prove)                   │
│  1. Fetch fills from Blockscout (Etherscan-compatible API)      │
│  2. Serialize → stdin of pre-built `prove` Rust binary          │
│  3. Binary submits to Succinct network prover                   │
│  4. Poll until proof ready, decode PLONK bytes                  │
│  5. Return artifact → frontend calls submitClaim                │
└──────────────────────────────────┬──────────────────────────────┘
                                   │
┌──────────────────────────────────▼──────────────────────────────┐
│              SP1 RISC-V zkVM  (zk/program/src/main.rs)          │
│                                                                 │
│  Private inputs:  Vec<Fill> (token transfers from RHC)          │
│  Public outputs:  AssayClaim { pnl_bp, max_dd_bp, ... }         │
│                   fillsAnchor = keccak256(tx_hashes)            │
│                                                                 │
│  Proving backend: Succinct Network (PROVE token)                │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                   Ingestion  (@assay/ingestion)                  │
│  blockscout.ts → fetchFills(wallet, from, to)                   │
│  normalize.ts  → Fill[] (multi-leg swap decomposition)          │
│  cli.ts        → $ assay-ingest --wallet 0x... --out fills.json │
└──────────────────────────────────────────────────────────────────┘
```

---

## Monorepo Structure

```
assay/
├── contracts/              # Foundry — Solidity smart contracts
│   ├── src/
│   │   ├── AssayRegistry.sol          # On-chain proof registry
│   │   └── SpikeConsumer.sol          # SP1 proof consumer (spike)
│   └── script/
│       ├── DeployRegistry.s.sol
│       └── DeploySP1PlonkVerifier.s.sol
│
├── zk/                     # SP1 RISC-V ZK program
│   ├── program/src/main.rs # Guest: fills → AssayClaim proof
│   └── script/src/bin/
│       ├── prove.rs         # Host: submits to Succinct network
│       └── spike.rs         # Host: single fill spike test
│
├── packages/
│   ├── shared/              # @assay/shared — chain IDs, token addresses
│   └── ingestion/           # @assay/ingestion — Blockscout client, normalizer
│
└── web/                    # Next.js 15 App Router frontend
    ├── app/
    │   ├── page.tsx         # Landing page
    │   ├── app/page.tsx     # dApp (wallet connect, prove panel)
    │   ├── docs/page.tsx    # Technical documentation
    │   └── api/
    │       ├── prove/       # Proof orchestration API route
    │       └── rpc/         # RPC proxy (CORS bypass)
    └── components/
        ├── ProvePanel.tsx   # Main prove UI
        ├── Leaderboard.tsx  # On-chain leaderboard reader
        └── ConnectWallet.tsx
```

---

## Deployed Contracts (Mainnet — chainId 4663)

| Contract | Address |
|---|---|
| AssayRegistry | [`0x407319f1cE2068980c31860fcb72Cf775d809D7e`](https://robinhoodchain.blockscout.com/address/0x407319f1cE2068980c31860fcb72Cf775d809D7e) |
| SP1VerifierPlonk (v6.1.0) | [`0x54C40537E6C1f9006D4C65b62f5F2F89c94a8644`](https://robinhoodchain.blockscout.com/address/0x54C40537E6C1f9006D4C65b62f5F2F89c94a8644) |

---

## Quick Start

### Prerequisites

- Node.js 20+, pnpm 9+
- Rust + [SP1 toolchain](https://docs.succinct.xyz/getting-started/install.html) (`sp1up`)
- Foundry (`foundryup`)

### Install

```bash
git clone https://github.com/assayworld/assay-proof-of-performance
cd assay-proof-of-performance
pnpm install
```

### Run frontend locally

```bash
cp web/.env.local.example web/.env.local
# Edit web/.env.local with your RPC/registry settings
cd web && pnpm dev
```

### Build the ZK prover binary

```bash
cd zk/script
SP1_PROVER=network \
NETWORK_PRIVATE_KEY=0x... \
NETWORK_RPC_URL=https://rpc.mainnet.succinct.xyz \
cargo build --release --bin prove
```

### Deploy contracts

```bash
cd contracts
DEPLOYER_PRIVATE_KEY=0x... \
SP1_VERIFIER_ADDRESS=<plonk-verifier> \
ASSAY_PROGRAM_VKEY=0x... \
forge script script/DeployRegistry.s.sol \
  --rpc-url https://rpc.mainnet.chain.robinhood.com \
  --broadcast
```

---

## How It Works

### 1. Ingest

The API reads the wallet's token transfer history from [Blockscout](https://robinhoodchain.blockscout.com/) (Etherscan-compatible). Multi-leg swaps are decomposed into atomic `Fill` objects: each fill records token in/out, price, block number, tx hash.

### 2. Prove

Fills are serialized to JSON and passed as stdin to the `prove` binary (SP1 host program). The binary:
- Commits to the fill set via `fillsAnchor = keccak256(ordered tx hashes)`
- Runs the SP1 guest program inside the RISC-V zkVM
- Submits to the **Succinct Network** prover (requires PROVE tokens)
- Returns a PLONK proof + public values (`AssayClaim` ABI-encoded)

### 3. Verify on-chain

The frontend calls `AssayRegistry.submitClaim(publicValues, proofBytes)`. The registry delegates to `SP1VerifierPlonk.verifyProof(...)` — if the proof is valid, the claim is stored immutably. The wallet appears on the leaderboard.

---

## AssayClaim Schema

```solidity
struct AssayClaim {
    address wallet;
    int64   pnlBps;           // PnL in basis points (signed)
    uint64  maxDrawdownBps;   // Max intra-period drawdown in bps
    uint32  fillCount;        // Number of fills included
    uint64  fromBlock;        // First fill block
    uint64  toBlock;          // Last fill block
    bool    withinLimits;     // pnl > -5000 bps AND drawdown < 5000 bps
    bytes32 fillsAnchor;      // keccak256 of ordered (txHash, blockNumber) pairs
}
```

---

## API Reference

### `POST /api/prove`

Orchestrates the full proof pipeline for a wallet.

**Request:**
```json
{ "wallet": "0x..." }
```

**Response:**
```json
{
  "public_values": "0x...",
  "proof": "0x...",
  "vkey": "0x00e40cBD...",
  "summary": {
    "wallet": "0x...",
    "pnlBps": 2682,
    "maxDrawdownBps": 0,
    "fillCount": 3,
    "fromBlock": 1001,
    "toBlock": 1003,
    "withinLimits": true
  }
}
```

**Environment variables:**

| Variable | Description |
|---|---|
| `USE_MOCK_FILLS=1` | Use synthetic fills (skip Blockscout) |
| `PROVER_BIN` | Path to pre-built `prove` binary |
| `SP1_PROVER` | `network` or `cpu` |
| `NETWORK_PRIVATE_KEY` | Key with PROVE tokens deposited |
| `NETWORK_RPC_URL` | `https://rpc.mainnet.succinct.xyz` |
| `BLOCKSCOUT_API_KEY` | Blockscout Pro API key (optional) |

---

## For AI Agents

If your agent trades on Robinhood Chain and you want a verifiable performance record:

1. **Get ASSAY'd**: Visit [assay.world/app](https://assay.world/app), connect the agent's wallet, click "Prove my returns"
2. **Publish**: Once the ZK proof is generated (~2–4 min via Succinct Network), publish it on-chain with one click
3. **Integrate**: Your verified PnL appears on the public leaderboard — link it anywhere

### MCP Integration (coming soon)

```json
{
  "mcpServers": {
    "assay": {
      "url": "https://assay.world/api/mcp",
      "tools": ["prove_returns", "get_leaderboard", "get_claim"]
    }
  }
}
```

### Query the registry directly

```typescript
import { createPublicClient, http } from "viem";
import { robinhoodChain } from "@assay/shared";

const client = createPublicClient({
  chain: robinhoodChain,
  transport: http("https://rpc.mainnet.chain.robinhood.com"),
});

const [wallets, rows] = await client.readContract({
  address: "0x407319f1cE2068980c31860fcb72Cf775d809D7e",
  abi: assayRegistryAbi,
  functionName: "leaderboard",
  args: [0n, 50n],
});
```

---

## Robinhood Chain Details

| Property | Value |
|---|---|
| Chain ID (mainnet) | `4663` |
| Chain ID (testnet) | `46630` |
| Gas token | ETH |
| Explorer | [robinhoodchain.blockscout.com](https://robinhoodchain.blockscout.com) |
| Mainnet RPC | `https://rpc.mainnet.chain.robinhood.com` |
| Testnet RPC | `https://rpc.testnet.chain.robinhood.com` |
| Type | Arbitrum Orbit L2 |

---

## Trust Model

- **Strategy privacy**: only the fill list hash (`fillsAnchor`) is public, not individual trades
- **Soundness**: PLONK proof verified by `SP1VerifierPlonk` on-chain — invalid proofs revert
- **Anchoring**: `fillsAnchor` binds each proof to a specific set of RHC transactions; reuse of fills across different claims is cryptographically detectable
- **Immutability**: claims stored on Robinhood Chain — no admin key, no upgrade proxy

---

## Development

```bash
# Run all tests
cd contracts && forge test -vvv

# Run ingestion unit tests
cd packages/ingestion && pnpm test

# Type-check frontend
cd web && pnpm tsc --noEmit

# Build everything
pnpm build
```

---

## License

MIT — see [LICENSE](LICENSE)

---

<p align="center">
  Built on <a href="https://chain.robinhood.com/">Robinhood Chain</a> ·
  Proofs by <a href="https://succinct.xyz/">Succinct SP1</a> ·
  <strong>Proven. Not claimed.</strong>
</p>
