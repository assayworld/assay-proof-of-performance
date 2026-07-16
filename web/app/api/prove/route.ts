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

export const runtime = "nodejs";
export const maxDuration = 600;

/**
 * Orchestrates the proof pipeline:
 *   1. ingest real fills (Blockscout Pro API, mainnet)  -> fills.json
 *   2. run the SP1 prover (Rust) over fills.json         -> claim.json artifact
 *   3. return the artifact so the client can publish it on-chain
 *
 * Set USE_MOCK_FILLS=1 to exercise the pipeline without live data.
 * The repo root is resolved relative to the web app (../).
 */
function run(cmd: string, args: string[], cwd: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd, env: process.env });
    let out = "";
    let err = "";
    p.stdout.on("data", (d) => (out += d.toString()));
    p.stderr.on("data", (d) => (err += d.toString()));
    p.on("close", (code) =>
      code === 0 ? resolve(out) : reject(new Error(err || `exit ${code}`)),
    );
    p.on("error", reject);
  });
}

export async function POST(req: Request) {
  try {
    const { wallet } = (await req.json()) as { wallet?: string };
    if (!wallet || !/^0x[0-9a-fA-F]{40}$/.test(wallet)) {
      return NextResponse.json({ error: "invalid wallet" }, { status: 400 });
    }

    // 1. Ingest.
    let bundle;
    if (process.env.USE_MOCK_FILLS === "1") {
      bundle = mockFillsBundle(wallet);
    } else {
      const transfers = await new BlockscoutClient().tokenTransfers(wallet);
      const cfg: NormalizeConfig = {
        settlementTokens: new Set(
          (process.env.SETTLEMENT_TOKENS ?? "")
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
        ),
        settlementDecimals: Number(process.env.SETTLEMENT_DECIMALS ?? "6"),
      };
      bundle = normalizeFills(wallet, transfers, cfg);
    }

    if (bundle.fills.length === 0) {
      return NextResponse.json(
        { error: "no fills found for wallet (check SETTLEMENT_TOKENS / try --mock)" },
        { status: 422 },
      );
    }

    // 2. Prove (Rust). Repo root is one level up from web/.
    const repoRoot = join(process.cwd(), "..");
    const zkDir = join(repoRoot, "zk");
    const dir = await mkdtemp(join(tmpdir(), "assay-"));
    const fillsPath = join(dir, "fills.json");
    const outPath = join(dir, "claim.json");
    await writeFile(fillsPath, JSON.stringify(bundle));

    await run(
      "cargo",
      ["run", "--release", "--bin", "prove", "--", "--input", fillsPath, "--out", outPath],
      zkDir,
    );

    const artifact = JSON.parse(await readFile(outPath, "utf8"));
    return NextResponse.json(artifact);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "prover failed" },
      { status: 500 },
    );
  }
}
