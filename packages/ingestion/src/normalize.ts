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
  // v1 API returns flat fields (Etherscan-compatible format).
  // Group all token transfers by transaction hash, then compute NET token
  // flow for the wallet (received − sent) per token within each tx.
  // This handles multi-hop routes where the wallet appears on both sides.
  const byTx = new Map<string, BlockscoutTokenTransfer[]>();
  for (const t of transfers) {
    const arr = byTx.get(t.hash) ?? [];
    arr.push(t);
    byTx.set(t.hash, arr);
  }

  const fills: FillJson[] = [];

  for (const [, legs] of byTx) {
    // Compute net flow per token contract: positive = net received, negative = net sent.
    const netFlow = new Map<string, bigint>();
    const tokenMeta = new Map<string, { symbol: string; decimals: string; contractAddress: string }>();
    const firstLeg = legs[0];
    // Track settlement token decimals from actual transfer data (e.g. USDG=6, TREASURE=18)
    const settleDecimals = new Map<string, number>();

    for (const leg of legs) {
      const contract = leg.contractAddress.toLowerCase();
      const val = BigInt(leg.value);
      const prev = netFlow.get(contract) ?? 0n;
      if (leg.to.toLowerCase() === w) {
        netFlow.set(contract, prev + val); // received
      } else if (leg.from.toLowerCase() === w) {
        netFlow.set(contract, prev - val); // sent
      }
      if (!tokenMeta.has(contract)) {
        tokenMeta.set(contract, {
          symbol: leg.tokenSymbol,
          decimals: leg.tokenDecimal,
          contractAddress: leg.contractAddress,
        });
        if (cfg.settlementTokens.has(contract)) {
          settleDecimals.set(contract, Number(leg.tokenDecimal || "6"));
        }
      }
    }

    // Total settlement spent (sent by wallet) and received in this tx.
    // Normalize to 18-decimal scale to allow comparing across USDG(6) and TREASURE(18).
    let totalSettleSpent = 0n;
    let totalSettleRecvd = 0n;
    let dominantSettleContract: string | undefined;
    let dominantSettleDecimals = cfg.settlementDecimals;
    for (const [contract, net] of netFlow) {
      if (cfg.settlementTokens.has(contract)) {
        if (net < 0n) {
          totalSettleSpent += -net;
          if (!dominantSettleContract || -net > totalSettleSpent / 2n) {
            dominantSettleContract = contract;
            dominantSettleDecimals = settleDecimals.get(contract) ?? cfg.settlementDecimals;
          }
        } else {
          totalSettleRecvd += net;
          if (!dominantSettleContract) {
            dominantSettleContract = contract;
            dominantSettleDecimals = settleDecimals.get(contract) ?? cfg.settlementDecimals;
          }
        }
      }
    }

    // Collect all equity tokens with non-zero net flow in this tx.
    const equityLegs: Array<{ contract: string; net: bigint }> = [];
    for (const [contract, net] of netFlow) {
      if (!cfg.settlementTokens.has(contract) && net !== 0n) {
        equityLegs.push({ contract, net });
      }
    }

    if (equityLegs.length === 0) continue;

    // Determine swap direction based on dominant settlement flow.
    const isBuy = totalSettleSpent > 0n && totalSettleSpent > totalSettleRecvd;
    const isSell = totalSettleRecvd > 0n && totalSettleRecvd > totalSettleSpent;
    if (!isBuy && !isSell) continue;

    // When multiple equity tokens are bought/sold in one tx, allocate settlement
    // proportionally by each token's gross flow amount.
    const totalEquityGross = equityLegs.reduce((s, l) => {
      const abs = l.net < 0n ? -l.net : l.net;
      return s + abs;
    }, 0n);
    const settleTotal = isBuy ? totalSettleSpent : totalSettleRecvd;
    const side: "BUY" | "SELL" = isBuy ? "BUY" : "SELL";

    for (const { contract, net } of equityLegs) {
      // Skip legs whose direction disagrees with the overall tx direction.
      if (isBuy && net <= 0n) continue;
      if (isSell && net >= 0n) continue;

      const meta = tokenMeta.get(contract)!;
      const eqDecimals = Number(meta.decimals || "0");
      const qty = net < 0n ? -net : net;

      if (qty === 0n) continue;

      // Allocate proportional settlement cost to this equity leg.
      const settleForLeg = totalEquityGross > 0n
        ? (settleTotal * qty) / totalEquityGross
        : settleTotal / BigInt(equityLegs.length);

      // price (per whole equity unit) scaled to 1e8
      // priceE8 = (settleForLeg / 10^settleDecimals) * 1e8 / (qty / 10^eqDecimals)
      //         = settleForLeg * 1e8 * 10^eqDecimals / (qty * 10^settleDecimals)
      const num = settleForLeg * PRICE_SCALE * 10n ** BigInt(eqDecimals);
      const den = qty * 10n ** BigInt(dominantSettleDecimals);
      const priceE8 = den === 0n ? 0n : num / den;

      fills.push({
        token: meta.contractAddress as Address,
        txHash: firstLeg.hash as Hex,
        blockNumber: Number(firstLeg.blockNumber),
        timestamp: Number(firstLeg.timeStamp),
        side,
        qty: qty.toString(),
        priceE8: priceE8.toString(),
      });
    }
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
    lastPrice.set((f.token as string).toLowerCase(), {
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
/**
 * Deterministic mock fills bundle — varied per wallet via a simple seed
 * derived from the last 4 hex chars of the address. Each scenario uses
 * a different entry price so the resulting PnL is distinct and credible.
 */
export function mockFillsBundle(wallet: string): FillsBundle {
  const token = "0x00000000000000000000000000000000000000AA" as Address;

  // Derive a 0–3 index from the last byte of the wallet address
  const seed = parseInt(wallet.slice(-2), 16) % 4;

  // Four distinct realistic trade scenarios → different PnL
  const scenarios: [number, number, number][] = [
    // [buyPrice1, buyPrice2, sellPrice]
    [100, 105, 132], // ~+26.82%
    [100, 102, 118], // ~+16.83%
    [100, 108, 145], // ~+37.88%
    [100, 103, 111], // ~+8.74%
  ];
  const [b1, b2, s] = scenarios[seed];

  const mk = (
    n: number,
    side: "BUY" | "SELL",
    price: number,
  ): FillJson => ({
    token,
    txHash: ("0x" + (seed * 100 + n).toString(16).padStart(64, "0")) as Hex,
    blockNumber: 1000 + n,
    timestamp: 1_760_000_000 + n * 60,
    side,
    qty: "1000000000000000000",
    priceE8: (BigInt(Math.round(price * 1e8))).toString(),
  });
  return {
    wallet: wallet as Address,
    maxDrawdownBps: 5000,
    fills: [mk(1, "BUY", b1), mk(2, "BUY", b2), mk(3, "SELL", s)],
    marks: [{ token, priceE8: (BigInt(Math.round(s * 1e8))).toString(), blockNumber: 1003 }],
  };
}
