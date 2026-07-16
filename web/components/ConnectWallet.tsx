"use client";

import { useAccount, useConnect, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { activeChain } from "@/lib/wagmi";

function short(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function ConnectWallet() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { connect, connectors, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const onWrongChain = isConnected && chainId !== activeChain.id;

  if (onWrongChain) {
    return (
      <button
        className="btn"
        disabled={isSwitching}
        onClick={() => switchChain({ chainId: activeChain.id })}
      >
        {isSwitching ? "Switching…" : `Switch to RHC`}
      </button>
    );
  }

  if (isConnected && address) {
    return (
      <button className="btn btn-ghost" onClick={() => disconnect()}>
        {short(address)}
      </button>
    );
  }

  const injected = connectors[0];
  return (
    <button
      className="btn"
      disabled={!injected || isPending}
      onClick={() => injected && connect({ connector: injected, chainId: activeChain.id })}
    >
      {isPending ? "Connecting…" : "Connect wallet"}
    </button>
  );
}
