import { spawn } from "node:child_process";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse } from "next/server";
import {
  BlockscoutClient,
  mockFillsBundle,
  normalizeFills,
  type NormalizeConfig,
} from "@assay/ingestion";

// RHC mainnet settlement tokens (TREASURE + USDG) — used when SETTLEMENT_TOKENS env is not set.
const RHC_SETTLEMENT_TOKENS_DEFAULT = new Set([
  "0xa7ded605ac34021a754d2e9c54f1ee47a79e1ede", // TREASURE
  "0x5fc5360d0400a0fd4f2af552add042d716f1d168", // USDG
  "0x0bd7d308f8e1639fab988df18a8011f41eacad73", // WETH
]);

export const runtime = "nodejs";
export const maxDuration = 600;

// Simple in-process mutex: only one prove job runs at a time.
// Concurrent requests get a 429 with a retry hint.
// For multi-instance deployments, replace with Redis-based lock.
let provingInProgress = false;

/**
 * Proof pipeline:
 *   1. Ingest real fills from Blockscout → fills.json
 *   2. Run pre-built SP1 prover binary → claim.json artifact
 *   3. Return artifact so client can publish on-chain
 *
 * Env vars:
 *   USE_MOCK_FILLS=1          — skip Blockscout, use synthetic fills
 *   PROVER_BIN                — path to pre-built `prove` binary
 *                               default: <repoRoot>/zk/target/release/prove
 *   SP1_PROVER=network        — use Succinct network prover
 *   NETWORK_PRIVATE_KEY=...   — requester key with PROVE tokens deposited
 *   NETWORK_RPC_URL=...       — Succinct mainnet RPC (rpc.mainnet.succinct.xyz)
 *   SETTLEMENT_TOKENS=0x...   — comma-separated settlement token addresses
 */
function run(
  cmd: string,
  args: string[],
  cwd: string,
  extraEnv?: Record<string, string>,
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, ...extraEnv };
    const p = spawn(cmd, args, { cwd, env });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (d) => (stdout += d.toString()));
    p.stderr.on("data", (d) => (stderr += d.toString()));
    p.on("close", (code) =>
      code === 0
        ? resolve({ stdout, stderr })
        : reject(new Error(stderr.slice(-2000) || `exit ${code}`)),
    );
    p.on("error", reject);
  });
}

export async function POST(req: Request) {
  if (provingInProgress) {
    return NextResponse.json(
      {
        error:
          "A proof is already being generated. " +
          "The prover handles one job at a time — please try again in ~3 minutes.",
        retryAfterSecs: 180,
      },
      { status: 429 },
    );
  }

  try {
    const { wallet } = (await req.json()) as { wallet?: string };
    if (!wallet || !/^0x[0-9a-fA-F]{40}$/.test(wallet)) {
      return NextResponse.json({ error: "invalid wallet" }, { status: 400 });
    }

    // ── 1. Ingest fills ──────────────────────────────────────────────────────
    let bundle;
    if (process.env.USE_MOCK_FILLS === "1") {
      bundle = mockFillsBundle(wallet);
    } else {
      const client = new BlockscoutClient();
      const transfers = await client.tokenTransfers(wallet);
      // Default to RHC native settlement tokens (TREASURE + USDG + WETH).
      // Override via SETTLEMENT_TOKENS=0x...,0x... env var.
      const envTokens = (process.env.SETTLEMENT_TOKENS ?? "")
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      const cfg: NormalizeConfig = {
        settlementTokens: envTokens.length > 0
          ? new Set(envTokens)
          : RHC_SETTLEMENT_TOKENS_DEFAULT,
        settlementDecimals: Number(process.env.SETTLEMENT_DECIMALS ?? "18"),
      };
      bundle = normalizeFills(wallet, transfers, cfg);
    }

    if (bundle.fills.length === 0) {
      return NextResponse.json(
        {
          error:
            "No fills found for this wallet on Robinhood Chain. " +
            "Make sure the wallet has token swaps on RHC.",
        },
        { status: 422 },
      );
    }

    provingInProgress = true;

    // ── 2. Prove (pre-built binary) ──────────────────────────────────────────
    const repoRoot = process.env.REPO_ROOT ?? join(process.cwd(), "..");
    const proverBin =
      process.env.PROVER_BIN ??
      join(repoRoot, "zk", "target", "release", "prove");

    const dir = await mkdtemp(join(tmpdir(), "assay-"));
    const fillsPath = join(dir, "fills.json");
    const outPath = join(dir, "claim.json");
    await writeFile(fillsPath, JSON.stringify(bundle));

    console.log(`[prove] ${bundle.fills.length} fills → ${proverBin}`);
    console.log(
      `[prove] SP1_PROVER=${process.env.SP1_PROVER ?? "cpu"} NETWORK_RPC=${process.env.NETWORK_RPC_URL ?? ""}`,
    );

    await run(proverBin, ["--input", fillsPath, "--out", outPath], repoRoot);

    const artifact = JSON.parse(await readFile(outPath, "utf8"));
    return NextResponse.json(artifact);
  } catch (e) {
    console.error("[prove] error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "prover failed" },
      { status: 500 },
    );
  } finally {
    provingInProgress = false;
  }
}
