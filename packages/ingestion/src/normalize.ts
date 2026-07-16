import type { Address, Hex } from "viem";
import type { BlockscoutTokenTransfer } from "./blockscout.js";

/** JSON shape consumed by the Rust prover (`prove --input fills.json`). */
export interface FillJson {
  token: Address;
  txHash: Hex;
  blockNumber: number;
  timestamp: number;
  side: "BUY" | "SELL";
  qty: string; // base units (integer string)
  priceE8: string; // price scaled by 1e8 (integer string)
}

export interface MarkJson {
  token: Address;
  priceE8: string;
  blockNumber: number;
}

export interface FillsBundle {
  wallet: Address;
  maxDrawdownBps: number;
  fills: FillJson[];
  marks: MarkJson[];
}

export interface NormalizeConfig {
  /** Settlement/stable tokens used to infer a trade price (lowercased addresses). */
  settlementTokens: Set<string>;
  /** Decimals of the settlement token (assumed uniform in v1). */
  settlementDecimals: number;
}

const PRICE_SCALE = 100_000_000n; // 1e8

/**
 * Infer fills from raw token transfers by pairing, within a single tx, the
 * equity-token leg with the settlement-token leg (a DEX swap).
 *
 * - wallet RECEIVES equity + SENDS settlement  => BUY
 * - wallet SENDS equity + RECEIVES settlement  => SELL
 *
 * price = settlementAmount / equityQty, scaled to 1e8.
 *
 * NOTE (Phase 2 crux): the exact RHC DEX event/settlement layout should be
 * confirmed against real data. This pairing heuristic is the v1 adapter and is
 * intentionally isolated so it can be swapped for a protocol-specific decoder.
 */
export function normalizeFills(
  wallet: string,
  transfers: BlockscoutTokenTransfer[],
  cfg: NormalizeConfig,
  maxDrawdownBps = 5000,
): FillsBundle {
  const w = wallet.toLowerCase();
  const byTx = new Map<string, BlockscoutTokenTransfer[]>();
  for (const t of transfers) {
    const arr = byTx.get(t.transaction_hash) ?? [];
    arr.push(t);
    byTx.set(t.transaction_hash, arr);
  }

  const fills: FillJson[] = [];

  for (const [, legs] of byTx) {
    const equityLeg = legs.find(
      (l) => !cfg.settlementTokens.has(l.token.address.toLowerCase()),
    );
    const settleLeg = legs.find((l) =>
      cfg.settlementTokens.has(l.token.address.toLowerCase()),
    );
    if (!equityLeg || !settleLeg) continue; // not a recognizable swap

    const walletGotEquity = equityLeg.to.hash.toLowerCase() === w;
    const walletGotSettle = settleLeg.to.hash.toLowerCase() === w;

    let side: "BUY" | "SELL";
    if (walletGotEquity && !walletGotSettle) side = "BUY";
    else if (!walletGotEquity && walletGotSettle) side = "SELL";
    else continue;

    const eqDecimals = Number(equityLeg.token.decimals || "0");
    const qty = BigInt(equityLeg.total.value); // base units
    const settleRaw = BigInt(settleLeg.total.value);

    if (qty === 0n) continue;

    // price (per whole equity unit) scaled to 1e8:
    // priceE8 = settleRaw * 1e8 * 10^eqDecimals / (qty * 10^settleDecimals)
    const num = settleRaw * PRICE_SCALE * 10n ** BigInt(eqDecimals);
    const den = qty * 10n ** BigInt(cfg.settlementDecimals);
    const priceE8 = den === 0n ? 0n : num / den;

    fills.push({
      token: equityLeg.token.address as Address,
      txHash: equityLeg.transaction_hash as Hex,
      blockNumber: equityLeg.block_number,
      timestamp: Math.floor(new Date(equityLeg.timestamp).getTime() / 1000),
      side,
      qty: qty.toString(),
      priceE8: priceE8.toString(),
    });
  }

  // Deterministic order: by block, then txHash — must match what the anchor expects.
  fills.sort((a, b) =>
    a.blockNumber === b.blockNumber
      ? a.txHash.localeCompare(b.txHash)
      : a.blockNumber - b.blockNumber,
  );

  // v1: mark open positions at their last traded price.
  const lastPrice = new Map<string, { priceE8: string; blockNumber: number }>();
  for (const f of fills) {
    lastPrice.set(f.token.toLowerCase(), {
      priceE8: f.priceE8,
      blockNumber: f.blockNumber,
    });
  }
  const marks: MarkJson[] = [...lastPrice.entries()].map(([token, v]) => ({
    token: token as Address,
    priceE8: v.priceE8,
    blockNumber: v.blockNumber,
  }));

  return { wallet: wallet as Address, maxDrawdownBps, fills, marks };
}

/** Deterministic sample bundle to exercise the prover pipeline without live data. */
export function mockFillsBundle(wallet: string): FillsBundle {
  const token = "0x00000000000000000000000000000000000000AA" as Address;
  const mk = (
    n: number,
    side: "BUY" | "SELL",
    price: number,
  ): FillJson => ({
    token,
    txHash: ("0x" + n.toString(16).padStart(64, "0")) as Hex,
    blockNumber: 1000 + n,
    timestamp: 1_760_000_000 + n * 60,
    side,
    qty: "1000000000000000000", // 1.0 @ 18 decimals
    priceE8: (BigInt(Math.round(price * 1e8))).toString(),
  });
  return {
    wallet: wallet as Address,
    maxDrawdownBps: 5000,
    fills: [mk(1, "BUY", 100), mk(2, "BUY", 105), mk(3, "SELL", 130)],
    marks: [{ token, priceE8: (130n * PRICE_SCALE).toString(), blockNumber: 1003 }],
  };
}
