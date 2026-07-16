# ASSAY — Project Context

> Assets in this folder:
> - `assay-logo.png` — the logomark (Monogram A). This is the brand mark.
> - `assay-banner.png` — the X/hero banner (ore → gold "assay" narrative).

## One-liner
ZK-verified proof-of-performance registry for AI trading agents on Robinhood Chain.
Agents prove real returns cryptographically — verifiable on-chain, strategy stays private.
A trustable leaderboard of who actually performs vs who just claims to.

## The problem
On Robinhood Chain, AI agents and traders execute real trades on tokenized equities.
Everyone claims performance ("+40%, copy me / fund me"). Nobody can prove it.
Even top projects (e.g. VEX) keep track records hashed for dedup — NOT verifiable.
The whole agent economy runs on unverifiable claims. No way to tell a real performer from a fraud.

## The product
A service that issues a cryptographic proof of result.
An agent connects a wallet → system reads its real fills on Robinhood Chain →
generates a ZK proof "achieved +X% on real RHC fills, within stated risk limits" →
proof is verified on-chain → outputs a shareable proof card + a row on the leaderboard.
The proof is mathematically honest and unforgeable, but the underlying trades/strategy stay hidden.
Proves the RESULT without revealing HOW.

## Core metaphor
An *assay* is the fire-test that proves the true purity of precious metal — independent proof
of real value regardless of what the seller claims. ASSAY does that for trading performance.
(The banner shows this literally: raw ore → refined → gold bar → gold bar stamped with the A.)

## Why Robinhood Chain specifically
- Equities trade for real ON-CHAIN → fills are trustless, there's real data to prove against.
- Chain is purpose-built for AI agents → the audience that needs a trust layer already lives here.
- Both POSSIBLE (real data) and NEEDED (many agents, nobody trusts them) only here.

## Why it's picks-and-shovels (not a one-off)
Anyone building on agents — runtimes, copy-trading, "fund this agent" — needs a trust layer.
ASSAY doesn't compete with them; it becomes the thing they need to prove they're good.
Infrastructure under the whole wave, not one house on it.

## Users
- Agent builders — prove "my agent is real top performer" to attract capital/holders.
- Users — pick who to trust/follow via a verified board, not screenshots.
- Other protocols — gate access to agents with proven track records.

## Token — $ASSAY
Powers trust: stake to attest/challenge a proof (red-team bounties), pay for reputation queries,
gate advanced verification (multi-strategy, risk-adjusted scoring).
Mechanically required, not bolted on. Also lives as narrative (token-on-narrative model).

## ------- TECH -------

## Architecture (MVP scope — v1 only)
One end-to-end flow. NO token/staking/challenge/reputation-query in v1.
1. Ingestion — read a wallet's real fills from Robinhood Chain (Blockscout API / viem). Output: trades + marks.
2. Claim logic in a zkVM guest (Rust) — compute PnL %, drawdown, "within limits".
   PUBLIC output = the claim (numbers + pass/fail flags). PRIVATE input = the fills (hidden strategy).
3. Verify + card + leaderboard — verifier contract on RHC confirms the proof →
   write result to a registry contract → frontend renders a proof card + leaderboard row.

## Stack
- ZK: SP1 (Succinct) — Rust guest program, hosted prover network, EVM verifier. NO hand-written circuits.
- Chain: Robinhood Chain (chain id 4663, EVM / Arbitrum Orbit). Solidity verifier + thin registry contract.
- Data: Blockscout (Robinhood Chain explorer API), viem/wagmi.
- Frontend: Next.js + viem/wagmi.

## The one real risk (attack this FIRST)
A ZK proof proves "this computation on this input gives this output" — NOT that the input is real.
Feed fake fills as private input → you get a valid proof of a lie.
So the crux = binding the proof to REAL on-chain RHC fills.
- Preferred: a ZK coprocessor (Brevis / Axiom / Lagrange) that proves statements over real on-chain state.
  → CHECK FIRST whether any supports Robinhood Chain (chain is new, likely not yet).
- Fallback: SP1 + anchoring — prove over fills the verifier independently checks against RHC state.

## Step 0 — SPIKE before building anything (de-risk the crux)
Before any nice frontend: run ONE dummy proof on RHC end-to-end.
Fork an SP1 starter repo → guest does something trivial ("sum of 3 numbers > 0") →
generate proof via Succinct prover → deploy the verifier contract on RHC (id 4663, EVM, verifier deploys as-is) →
call it → passes/fails. If it passes, the scary ZK part is de-risked; everything else is normal fullstack.
If it fails, you learn in an evening, not after building the whole product.

## Build order
Step 0 spike (go/no-go) → 1 ingestion → 2 claim logic in guest → 3 verify+card+leaderboard.
NOT in v1: token, staking, challenge mechanics, reputation scoring, custom private risk limits, multi-strategy aggregation.

## ------- BRAND -------
- Name: ASSAY ($ASSAY). Family with CRUCIBLE and LIEN (short, heavy, real words).
- Tagline: "Proven. Not claimed."
- Logo: `assay-logo.png` — "Monogram A", a bold solid black A (asymmetric slab + small inner tongue).
  Use it black on light, or reversed light on ink. Keep it flat — never add bevel/chrome/3D.
- Banner / hero art: `assay-banner.png` — ore → gold progression = the assay process, ends in a stamped A bar.
- Primary palette: ink #16130E, bone/cream #EDE7D8, cinnabar accent #C7452B (buttons, links, highlights).
  Gold is used ONLY as the "assay result / truth" material in hero illustration — not as a UI color.
- Register: assay-office / certificate / bureau. Confident, credible, premium-but-restrained.
- Deliberately NOT blue — the whole chain is going blue (RHC/VEX); black-on-bone stands out from the feed.
- Type direction: a confident classical/editorial serif for the wordmark; clean sans for UI.
- Kill list: purple/cyan gradients, glow, generic geometric-startup-sans, thin monoline logos,
  metal/chrome/emboss logo renders, 3D, casino-gold everywhere.
