import { http, createConfig } from "wagmi";
import { injected } from "wagmi/connectors";
import { robinhoodChain, robinhoodChainTestnet } from "@assay/shared";

const chainId = Number(process.env.NEXT_PUBLIC_RHC_CHAIN_ID ?? 46630);
const rpcUrl = process.env.NEXT_PUBLIC_RHC_RPC_URL;
const isMainnet = chainId === 4663;

export const activeChain = isMainnet ? robinhoodChain : robinhoodChainTestnet;

export const wagmiConfig = isMainnet
  ? createConfig({
      chains: [robinhoodChain],
      connectors: [injected()],
      transports: {
        [robinhoodChain.id]: http(rpcUrl ?? robinhoodChain.rpcUrls.default.http[0]),
      },
      ssr: true,
    })
  : createConfig({
      chains: [robinhoodChainTestnet],
      connectors: [injected()],
      transports: {
        [robinhoodChainTestnet.id]: http(
          rpcUrl ?? robinhoodChainTestnet.rpcUrls.default.http[0],
        ),
      },
      ssr: true,
    });
