import type { Address } from "viem";

export const ASSAY_REGISTRY_ADDRESS = (process.env
  .NEXT_PUBLIC_ASSAY_REGISTRY_ADDRESS ?? "") as Address;

/** ABI subset the frontend needs from AssayRegistry. */
export const assayRegistryAbi = [
  {
    type: "function",
    name: "walletsCount",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "leaderboard",
    stateMutability: "view",
    inputs: [
      { name: "start", type: "uint256" },
      { name: "count", type: "uint256" },
    ],
    outputs: [
      { name: "addrs", type: "address[]" },
      {
        name: "rows",
        type: "tuple[]",
        components: [
          { name: "pnlBps", type: "int64" },
          { name: "maxDrawdownBps", type: "uint64" },
          { name: "fillCount", type: "uint32" },
          { name: "fromBlock", type: "uint64" },
          { name: "toBlock", type: "uint64" },
          { name: "withinLimits", type: "bool" },
          { name: "fillsAnchor", type: "bytes32" },
          { name: "provedAt", type: "uint64" },
          { name: "exists", type: "bool" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "submitClaim",
    stateMutability: "nonpayable",
    inputs: [
      { name: "publicValues", type: "bytes" },
      { name: "proofBytes", type: "bytes" },
    ],
    outputs: [],
  },
] as const;

export interface LeaderboardRow {
  wallet: Address;
  pnlBps: number;
  maxDrawdownBps: number;
  fillCount: number;
  fromBlock: number;
  toBlock: number;
  withinLimits: boolean;
  fillsAnchor: `0x${string}`;
  provedAt: number;
}
