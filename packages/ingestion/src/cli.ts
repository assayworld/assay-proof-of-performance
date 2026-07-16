#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import { BlockscoutClient } from "./blockscout.js";
import { mockFillsBundle, normalizeFills, type NormalizeConfig } from "./normalize.js";

/**
 * assay-ingest --wallet 0x... [--out fills.json] [--mock]
 *
 * Reads a wallet's real fills from Robinhood Chain via the Blockscout Pro API
 * (mainnet 4663) and writes the normalized bundle for the ZK prover.
 */
function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const SETTLEMENT_TOKENS = new Set<string>(
  (process.env.SETTLEMENT_TOKENS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
);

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
    const cfg: NormalizeConfig = {
      settlementTokens: SETTLEMENT_TOKENS,
      settlementDecimals: Number(process.env.SETTLEMENT_DECIMALS ?? "6"),
    };
    if (cfg.settlementTokens.size === 0) {
      console.error(
        "[ingest] WARNING: SETTLEMENT_TOKENS not set — no swaps can be priced. " +
          "Set it to the RHC stable/settlement token address(es).",
      );
    }
    bundle = normalizeFills(wallet, transfers, cfg);
  }

  writeFileSync(out, JSON.stringify(bundle, null, 2));
  console.error(`[ingest] wrote ${bundle.fills.length} fills -> ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
