import { defineChain } from "viem";

/**
 * Robinhood Chain — Arbitrum Orbit L2, ETH gas token.
 * Mainnet launched 2026-07-01. Blockscout Pro API is mainnet-only.
 */
export const robinhoodChain = defineChain({
  id: 4663,
  name: "Robinhood Chain",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.mainnet.chain.robinhood.com"] },
  },
  blockExplorers: {
    default: {
      name: "Blockscout",
      url: "https://robinhoodchain.blockscout.com",
      apiUrl: "https://api.blockscout.com/4663/api",
    },
  },
  testnet: false,
});

export const robinhoodChainTestnet = defineChain({
  id: 46630,
  name: "Robinhood Chain Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["https://rpc.testnet.chain.robinhood.com"] },
  },
  blockExplorers: {
    default: {
      name: "Blockscout",
      url: "https://explorer.testnet.chain.robinhood.com",
      apiUrl: "https://explorer.testnet.chain.robinhood.com/api",
    },
  },
  testnet: true,
});

export const CHAINS = {
  mainnet: robinhoodChain,
  testnet: robinhoodChainTestnet,
} as const;

export type RhcNetwork = keyof typeof CHAINS;

export function getChain(network: RhcNetwork) {
  return CHAINS[network];
}

/** Blockscout explorer API base for RHC mainnet (Etherscan-compatible v1 API). */
export const BLOCKSCOUT_API_BASE = "https://robinhoodchain.blockscout.com/api";

/** @deprecated Use BLOCKSCOUT_API_BASE */
export const BLOCKSCOUT_PRO_API_BASE = BLOCKSCOUT_API_BASE;

/**
 * Known token contract addresses on RHC mainnet (chainId 4663).
 * All tokens use 18 decimals.
 */
export const RHC_TOKENS = {
  TREASURE: "0xa7ded605ac34021a754d2e9c54f1ee47a79e1ede", // Sherwood Treasure Chest — settlement/stable
  USDG:     "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
  WETH:     "0x0Bd7D308f8E1639FAb988df18A8011f41EAcAD73",
  TSLA:     "0x322F0929c4625eD5bAd873c95208D54E1c003b2d",
  AAPL:     "0xaF3D76f1834A1d425780943C99Ea8A608f8a93f9",
  NVDA:     "0xd0601CE157Db5bdC3162BbaC2a2C8aF5320D9EEC",
  SPCX:     "0x4a0e65a3eccec6dbe60ae065f2e7bb85fae35eea",
} as const;

/** Settlement tokens used by the RHC DEX to price equity fills. */
export const RHC_SETTLEMENT_TOKENS = new Set([
  RHC_TOKENS.TREASURE.toLowerCase(),
  RHC_TOKENS.USDG.toLowerCase(),
]);
