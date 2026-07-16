import type { Address, Hex } from "viem";

/**
 * A single normalized fill read from Robinhood Chain.
 * This is the PRIVATE input to the ZK guest — never leaves the prover.
 */
export interface Fill {
  /** token contract of the tokenized equity */
  token: Address;
  /** transaction hash the fill was extracted from (used for anchoring) */
  txHash: Hex;
  /** block number the fill settled in */
  blockNumber: number;
  /** unix seconds */
  timestamp: number;
  /** BUY | SELL from the wallet's perspective */
  side: "BUY" | "SELL";
  /** signed quantity in base units (positive) */
  qty: string;
  /** execution price, scaled by 1e8 (fixed-point) */
  priceE8: string;
}

/** Latest mark price per token, scaled by 1e8. Used to value open positions. */
export interface Mark {
  token: Address;
  priceE8: string;
  blockNumber: number;
}

/**
 * The PUBLIC claim committed by the ZK guest.
 * Mirrors the Solidity `AssayClaim` struct decoded from publicValues.
 * The strategy (individual fills) stays private; only these results are revealed.
 */
export interface AssayClaim {
  wallet: Address;
  /** realized+unrealized PnL in basis points (100 = +1%) */
  pnlBps: number;
  /** max drawdown in basis points (positive number) */
  maxDrawdownBps: number;
  /** number of fills the proof was computed over */
  fillCount: number;
  /** first / last block covered — the anchoring window */
  fromBlock: number;
  toBlock: number;
  /** true if the run stayed within the stated risk limits */
  withinLimits: boolean;
  /** keccak256 over the ordered (txHash, blockNumber) list — binds proof to real fills */
  fillsAnchor: Hex;
}

/** Bundle handed from prover to the on-chain submit call. */
export interface ProofBundle {
  publicValues: Hex;
  proofBytes: Hex;
  vkey: Hex;
  claim: AssayClaim;
}

/** Risk limits the guest checks against (stated up front, public). */
export interface RiskLimits {
  maxDrawdownBps: number;
}
