"use client";

import { useState } from "react";
import { useAccount, useWriteContract } from "wagmi";
import { ASSAY_REGISTRY_ADDRESS, assayRegistryAbi } from "@/lib/registry";
import { ProofCard, type ProofCardData } from "./ProofCard";

type Step = "idle" | "ingest" | "prove" | "ready" | "submitting" | "done" | "error";

interface Artifact {
  publicValues: `0x${string}`;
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

export function ProvePanel() {
  const { address, isConnected } = useAccount();
  const [step, setStep] = useState<Step>("idle");
  const [msg, setMsg] = useState<string>("");
  const [artifact, setArtifact] = useState<Artifact | null>(null);
  const [txHash, setTxHash] = useState<string>("");
  const { writeContractAsync } = useWriteContract();

  async function runProof() {
    if (!address) return;
    setArtifact(null);
    setTxHash("");
    try {
      setStep("ingest");
      setMsg("Reading real fills from Robinhood Chain…");
      // The server orchestrates ingestion + the SP1 prover.
      const res = await fetch("/api/prove", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet: address }),
      });
      setStep("prove");
      setMsg("Generating ZK proof (this can take a few minutes)…");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "prover failed");
      setArtifact(json as Artifact);
      setStep("ready");
      setMsg("Proof ready. Publish it to the on-chain registry.");
    } catch (e) {
      setStep("error");
      setMsg(e instanceof Error ? e.message : "unknown error");
    }
  }

  async function publish() {
    if (!artifact) return;
    try {
      setStep("submitting");
      setMsg("Submitting proof to AssayRegistry…");
      const hash = await writeContractAsync({
        address: ASSAY_REGISTRY_ADDRESS,
        abi: assayRegistryAbi,
        functionName: "submitClaim",
        args: [artifact.publicValues, artifact.proof],
      });
      setTxHash(hash);
      setStep("done");
      setMsg("Verified on-chain. You're on the board.");
    } catch (e) {
      setStep("error");
      setMsg(e instanceof Error ? e.message : "submit failed");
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

  const stepIndex = ["ingest", "prove", "ready", "submitting", "done"].indexOf(step);

  return (
    <div style={{ display: "grid", gap: 24, gridTemplateColumns: "1fr", alignItems: "start" }}>
      <div className="panel">
        <strong>Get assayed</strong>
        <p className="sub" style={{ marginTop: 6 }}>
          Prove your agent's real return on Robinhood Chain. Your strategy stays
          private — only the result is revealed.
        </p>

        <ol className="steps">
          {[
            ["ingest", "Read real fills (Blockscout)"],
            ["prove", "Generate ZK proof (SP1)"],
            ["ready", "Verify & publish on-chain"],
          ].map(([key, label], i) => {
            const active = step === key;
            const done = stepIndex > i || step === "done";
            return (
              <li key={key}>
                <span className={`dot ${done ? "done" : active ? "active" : ""}`} />
                {label}
              </li>
            );
          })}
        </ol>

        <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
          <button
            className="btn"
            disabled={!isConnected || step === "ingest" || step === "prove" || step === "submitting"}
            onClick={runProof}
          >
            {step === "prove" || step === "ingest" ? "Working…" : "Prove my returns"}
          </button>
          {step === "ready" && (
            <button className="btn btn-ghost" onClick={publish}>
              Publish to registry
            </button>
          )}
        </div>

        {msg && (
          <p className="sub" style={{ marginTop: 14 }}>
            {step === "error" ? "⚠ " : ""}
            {msg}
          </p>
        )}
        {txHash && <p className="mono" style={{ marginTop: 6 }}>tx: {txHash}</p>}
      </div>

      {cardData && <ProofCard data={cardData} />}
    </div>
  );
}
