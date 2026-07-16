#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { RHC_SETTLEMENT_TOKENS } from "@assay/shared";
import { BlockscoutClient } from "./blockscout.js";
import { mockFillsBundle, normalizeFills, type NormalizeConfig } from "./normalize.js";

/**
 * assay-ingest --wallet 0x... [--out fills.json] [--mock]
 *
 * Reads a wallet's real fills from Robinhood Chain via the Blockscout explorer API
 * (mainnet 4663) and writes the normalized bundle for the ZK prover.
 *
 * Settlement tokens default to TREASURE + USDG (RHC native stablecoins).
 * Override via SETTLEMENT_TOKENS env var (comma-separated addresses).
 */
function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function buildSettlementTokens(): Set<string> {
  const envOverride = process.env.SETTLEMENT_TOKENS ?? "";
  if (envOverride.trim()) {
    return new Set<string>(
      envOverride.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    );
  }
  // Default: use the known RHC settlement tokens from shared constants
  return RHC_SETTLEMENT_TOKENS;
}

async function main() {
  const wallet = arg("wallet");
  const out = arg("out") ?? "fills.json";
  const mock = process.argv.includes("--mock");

  if (!wallet) {
    console.error("usage: assay-ingest --wallet 0x... [--out fills.json] [--mock]");
    process.exit(1);
  }

  let bundle;
  if (mock) {
    bundle = mockFillsBundle(wallet);
    console.error("[ingest] using MOCK fills");
  } else {
    const client = new BlockscoutClient();
    const transfers = await client.tokenTransfers(wallet);
    console.error(`[ingest] fetched ${transfers.length} token transfers`);
    const settlementTokens = buildSettlementTokens();
    const cfg: NormalizeConfig = {
      settlementTokens,
      settlementDecimals: Number(process.env.SETTLEMENT_DECIMALS ?? "18"), // TREASURE uses 18 decimals
    };
    console.error(`[ingest] settlement tokens: ${[...settlementTokens].join(", ")}`);
    bundle = normalizeFills(wallet, transfers, cfg);
  }

  writeFileSync(out, JSON.stringify(bundle, null, 2));
  console.error(`[ingest] wrote ${bundle.fills.length} fills -> ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
