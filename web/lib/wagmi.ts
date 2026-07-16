import { http, createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { robinhoodChain, robinhoodChainTestnet } from "@assay/shared";

const chainId = Number(process.env.NEXT_PUBLIC_RHC_CHAIN_ID ?? 46630);
const isMainnet = chainId === 4663;

// Use server-side proxy to avoid browser CORS issues with the RPC endpoint
const rpcUrl =
  typeof window !== "undefined"
    ? "/api/rpc"
    : (process.env.NEXT_PUBLIC_RHC_RPC_URL ??
        (isMainnet
          ? "https://rpc.mainnet.chain.robinhood.com"
          : "https://rpc.testnet.chain.robinhood.com"));

export const activeChain = isMainnet ? robinhoodChain : robinhoodChainTestnet;

export const wagmiConfig = isMainnet
  ? createConfig({
      chains: [robinhoodChain],
      connectors: [injected()],
      transports: {
        [robinhoodChain.id]: http(rpcUrl),
      },
      ssr: true,
    })
  : createConfig({
      chains: [robinhoodChainTestnet],
      connectors: [injected()],
      transports: {
        [robinhoodChainTestnet.id]: http(rpcUrl),
      },
      ssr: true,
    });
