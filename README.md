# ASSAY

> ZK-verified proof-of-performance registry for AI trading agents on Robinhood Chain.
> Agents prove real returns cryptographically — verifiable on-chain, strategy stays private.
> **Proven. Not claimed.**

See [`CONTEXT.md`](./CONTEXT.md) for the full product/brand context.

## Repo layout

```
contracts/        Foundry project: AssayRegistry, SpikeConsumer, SP1 verifier deploy scripts
zk/                SP1 workspace (Rust)
  lib/               shared, deterministic claim logic (host + guest, unit-tested without proving)
  program/           the ASSAY claim guest (PnL %, drawdown, within-limits — PUBLIC output)
  program-spike/     trivial "sum of 3 numbers > 0" guest — de-risks the ZK pipeline first
  script/            host bins: `spike`, `prove`, `vkey`
packages/
  shared/            chain configs (RHC mainnet 4663 / testnet 46630) + shared types
  ingestion/         Blockscout Pro API client + fills normalization (mainnet-only data)
web/                 Next.js + wagmi frontend: connect wallet, prove, proof card, leaderboard
```

## Network facts (verified 2026-07)

| | Testnet | Mainnet |
|---|---|---|
| Chain ID | `46630` | `4663` |
| RPC | `rpc.testnet.chain.robinhood.com` | `rpc.mainnet.chain.robinhood.com` |
| Explorer | `explorer.testnet.chain.robinhood.com` | `robinhoodchain.blockscout.com` |
| Blockscout **Pro API** | ❌ not supported yet | ✅ `api.blockscout.com/4663` |

There is no canonical Succinct SP1 verifier gateway deployed on RHC — **we deploy our
own** SP1 v6.1.0 Groth16 verifier (matches `sp1-sdk 6.1.1`). No ZK coprocessor
(Brevis/Axiom/Lagrange) currently supports RHC (chain id 4663), so v1 uses the
**SP1 + anchoring fallback**: the guest commits a `fillsAnchor` (keccak256 over
the ordered `(txHash, blockNumber)` list) and `AssayRegistry` has a pluggable
`IFillsAnchorChecker` to bind claims to real on-chain fills.

## Build order (matches CONTEXT.md)

0. **Scaffold** (this commit) — monorepo, chain config, contracts skeleton, guest skeleton, frontend skeleton.
1. **SPIKE (go/no-go)** — prove `program-spike`, deploy the SP1 verifier + `SpikeConsumer` on **testnet (46630)**, verify on-chain. This is the de-risking step — do this before anything else.
2. **Ingestion** — pull a real wallet's fills from **mainnet (4663)** via Blockscout Pro API (testnet unsupported), normalize to `fills.json`.
3. **Claim guest** — run `program` over real fills, produce the AssayClaim proof.
4. **Registry** — deploy `AssayRegistry` on RHC, submit proofs, verify + leaderboard write.
5. **Frontend** — connect wallet → prove → publish → proof card + leaderboard (already scaffolded).
6. **E2E on mainnet** with a real wallet.

## Prerequisites

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
curl -L https://foundry.paradigm.xyz | bash && foundryup
curl -L https://sp1up.succinct.xyz | bash && sp1up
```

Copy `.env.example` to `.env` and fill in a funded deployer key + (for real
proofs) a Succinct prover network key.

## Running things

```bash
# install JS deps
pnpm install

# contracts
cd contracts && forge build && forge test -vvv

# claim-logic unit tests (no proving)
cd zk && cargo test -p assay-lib

# SPIKE: prove + write proofs/spike.json (needs SP1_PROVER + NETWORK_PRIVATE_KEY, or SP1_PROVER=cpu for local)
cd zk && cargo run --release --bin spike

# print program vkeys (needed for contract deploys)
cd zk && cargo run --release --bin vkey

# deploy SP1 verifier, then SpikeConsumer, on RHC testnet
cd contracts && forge script script/DeploySP1Verifier.s.sol --rpc-url rhc_testnet --broadcast
cd contracts && forge script script/DeploySpike.s.sol --rpc-url rhc_testnet --broadcast

# ingestion (mainnet only)
pnpm --filter @assay/ingestion build
node packages/ingestion/dist/cli.js --wallet 0xYourAgentWallet --out fills.json
# or, to exercise the pipeline without live data:
node packages/ingestion/dist/cli.js --wallet 0xYourAgentWallet --out fills.json --mock

# claim proof
cd zk && cargo run --release --bin prove -- --input ../fills.json --out proofs/claim.json

# deploy the registry (once you have SP1_VERIFIER_ADDRESS + ASSAY_PROGRAM_VKEY)
cd contracts && forge script script/DeployRegistry.s.sol --rpc-url rhc_mainnet --broadcast

# frontend
pnpm web:dev
```

## The one real risk

A ZK proof proves "this computation on this input gives this output" — **not**
that the input is real. See `CONTEXT.md` → "The one real risk" and
`AssayRegistry.IFillsAnchorChecker` for how v1 addresses it.
