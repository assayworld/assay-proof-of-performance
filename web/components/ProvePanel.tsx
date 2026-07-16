"use client";

import { useState, useEffect, useRef } from "react";
import { useAccount, useWriteContract, useChainId } from "wagmi";
import { activeChain } from "@/lib/wagmi";
import { ASSAY_REGISTRY_ADDRESS, assayRegistryAbi } from "@/lib/registry";
import { ProofCard, type ProofCardData } from "./ProofCard";

type Step = "idle" | "ingest" | "prove" | "ready" | "submitting" | "done" | "error";

interface Artifact {
  // Rust prover outputs snake_case JSON keys
  public_values: `0x${string}`;
  proof: `0x${string}`;
  vkey: string;
  summary: {
    wallet: string;
    pnlBps: number;
    maxDrawdownBps: number;
    fillCount: number;
    fromBlock: number;
    toBlock: number;
    withinLimits: boolean;
  };
}

const STEPS: [Step, string][] = [
  ["ingest", "Read real fills (Blockscout)"],
  ["prove", "Generate ZK proof (SP1)"],
  ["ready", "Verify & publish on-chain"],
];

const STEP_MSGS: Record<Step, string> = {
  idle: "",
  ingest: "Reading real fills from Robinhood Chain…",
  prove: "Submitting to Succinct prover network — usually 2–4 min…",
  ready: "Proof ready. Review and publish to the on-chain registry.",
  submitting: "Submitting proof to AssayRegistry…",
  done: "Verified on-chain. You're on the board.",
  error: "",
};

function ElapsedTimer({ running }: { running: boolean }) {
  const [secs, setSecs] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      setSecs(0);
      ref.current = setInterval(() => setSecs((s) => s + 1), 1000);
    } else {
      if (ref.current) clearInterval(ref.current);
    }
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [running]);

  if (!running) return null;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return (
    <span className="elapsed-timer">
      {m > 0 ? `${m}m ` : ""}{String(s).padStart(2, "0")}s
    </span>
  );
}

function PulsingDots() {
  return <span className="pulsing-dots"><span /><span /><span /></span>;
}

export function ProvePanel() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const onCorrectChain = chainId === activeChain.id;
  const [step, setStep] = useState<Step>("idle");
  const [errMsg, setErrMsg] = useState<string>("");
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [txHash, setTxHash] = useState<string>("");
  const { writeContractAsync } = useWriteContract();

  const isWorking = step === "ingest" || step === "prove" || step === "submitting";
  const stepIndex = STEPS.findIndex(([key]) => key === step);

  async function runProof() {
    if (!address) return;
    setArtifact(null);
    setTxHash("");
    setErrMsg("");
    try {
      setStep("ingest");
      const res = await fetch("/api/prove", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet: address }),
      });
      const json = await res.json();
      if (res.status === 429) {
        throw new Error(
          "The prover is busy with another request. " +
          "Please try again in ~3 minutes."
        );
      }
      if (!res.ok) throw new Error(json.error ?? "prover failed");
      setStep("prove");
      setArtifact(json as Artifact);
      setStep("ready");
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "unknown error");
      setStep("error");
    }
  }

  async function publish() {
    if (!artifact) return;
    try {
      setStep("submitting");
      setErrMsg("");
      const hash = await writeContractAsync({
        address: ASSAY_REGISTRY_ADDRESS,
        abi: assayRegistryAbi,
        functionName: "submitClaim",
        args: [artifact.public_values, artifact.proof],
      });
      setTxHash(hash);
      setStep("done");
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "submit failed");
      setStep("error");
    }
  }

  const cardData: ProofCardData | null = artifact
    ? {
        wallet: artifact.summary.wallet,
        pnlBps: artifact.summary.pnlBps,
        maxDrawdownBps: artifact.summary.maxDrawdownBps,
        fillCount: artifact.summary.fillCount,
        fromBlock: artifact.summary.fromBlock,
        toBlock: artifact.summary.toBlock,
        withinLimits: artifact.summary.withinLimits,
      }
    : null;

  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "1fr", alignItems: "start" }}>
      <div className="panel">
        <strong>Get assayed</strong>
        <p className="sub" style={{ marginTop: 6 }}>
          Prove your agent's real return on Robinhood Chain. Your strategy stays
          private — only the result is revealed.
        </p>

        <ol className="steps">
          {STEPS.map(([key, label], i) => {
            const active = step === key;
            const done =
              step === "done" ||
              (stepIndex > i && step !== "error");
            return (
              <li key={key}>
                <span className={`dot ${done ? "done" : active ? "active" : ""}`} />
                {label}
                {active && isWorking && <PulsingDots />}
              </li>
            );
          })}
        </ol>

        <div style={{ marginTop: 18, display: "flex", gap: 10, alignItems: "center" }}>
          {isConnected && !onCorrectChain && (
            <p className="sub" style={{ marginTop: 14, opacity: 0.7 }}>
              ⚠ Wrong network — switch to Robinhood Chain (chainId {activeChain.id}) in your wallet.
            </p>
          )}
          <button
            className="btn"
            disabled={!isConnected || !onCorrectChain || isWorking}
            onClick={step === "error" || step === "done" ? () => { setStep("idle"); setErrMsg(""); setArtifact(null); setTxHash(""); } : runProof}
          >
            {isWorking
              ? <>Working… <ElapsedTimer running={isWorking} /></>
              : step === "done" || step === "error"
              ? "Prove again"
              : "Prove my returns"}
          </button>
          {step === "ready" && (
            <button className="btn btn-ghost" onClick={publish}>
              Publish to registry
            </button>
          )}
        </div>

        {step !== "idle" && step !== "error" && (
          <p className="sub" style={{ marginTop: 14 }}>
            {STEP_MSGS[step]}
          </p>
        )}
        {step === "error" && errMsg && (
          <p className="sub" style={{ marginTop: 14, opacity: 0.7 }}>
            ⚠ {errMsg}
          </p>
        )}
        {step === "done" && txHash && (
          <p className="mono" style={{ marginTop: 8, fontSize: 12, wordBreak: "break-all" }}>
            tx: {txHash}
          </p>
        )}
      </div>

      {cardData && <ProofCard data={cardData} />}
    </div>
  );
}
