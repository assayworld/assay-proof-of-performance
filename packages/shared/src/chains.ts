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

/** Blockscout Pro API base (mainnet only). */
export const BLOCKSCOUT_PRO_API_BASE = "https://api.blockscout.com/4663";
