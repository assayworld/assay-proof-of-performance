//! Claim prover — reads normalized fills (from ingestion) and produces a Groth16
//! proof of the AssayClaim, plus the artifact for on-chain submission.
//!
//! Usage:
//!   cargo run --release --bin prove -- --input ../fills.json --out proofs/claim.json

use alloy_primitives::Address;
use alloy_sol_types::SolType;
use anyhow::{Context, Result};
use assay_lib::{compute_anchor, AssayClaim, ClaimInput, Fill, Mark};
use assay_script::{hex0x, save_artifact, ProofArtifact};
use clap::Parser;
use serde::Deserialize;
use sp1_sdk::{
    blocking::{Prover, ProveRequest, ProverClient},
    include_elf, Elf, HashableKey, ProvingKey, SP1Stdin,
};

pub const CLAIM_ELF: Elf = include_elf!("assay-program");

#[derive(Parser, Debug)]
struct Args {
    /// Path to the normalized fills JSON produced by ingestion.
    #[arg(long, default_value = "fills.json")]
    input: String,
    /// Where to write the proof artifact.
    #[arg(long, default_value = "proofs/claim.json")]
    out: String,
    /// Run the guest in the SP1 executor only (no proof) to sanity-check the claim.
    #[arg(long, default_value_t = false)]
    execute_only: bool,
}

#[derive(Debug, Deserialize)]
struct FillDto {
    token: String,
    #[serde(rename = "txHash")]
    tx_hash: String,
    #[serde(rename = "blockNumber")]
    block_number: u64,
    timestamp: u64,
    side: String,
    qty: String,
    #[serde(rename = "priceE8")]
    price_e8: String,
}

#[derive(Debug, Deserialize)]
struct MarkDto {
    token: String,
    #[serde(rename = "priceE8")]
    price_e8: String,
    #[serde(rename = "blockNumber")]
    block_number: u64,
}

#[derive(Debug, Deserialize)]
struct InputDto {
    wallet: String,
    #[serde(rename = "maxDrawdownBps")]
    max_drawdown_bps: u64,
    fills: Vec<FillDto>,
    #[serde(default)]
    marks: Vec<MarkDto>,
}

fn parse_addr(s: &str) -> Result<[u8; 20]> {
    Ok(s.parse::<Address>().context("bad address")?.into_array())
}

fn parse_b32(s: &str) -> Result<[u8; 32]> {
    let bytes = hex::decode(s.trim_start_matches("0x"))?;
    let mut out = [0u8; 32];
    out.copy_from_slice(&bytes);
    Ok(out)
}

fn build_input(dto: InputDto) -> Result<ClaimInput> {
    let fills = dto
        .fills
        .into_iter()
        .map(|f| -> Result<Fill> {
            Ok(Fill {
                token: parse_addr(&f.token)?,
                tx_hash: parse_b32(&f.tx_hash)?,
                block_number: f.block_number,
                timestamp: f.timestamp,
                is_buy: f.side.eq_ignore_ascii_case("BUY"),
                qty: f.qty.parse().context("bad qty")?,
                price_e8: f.price_e8.parse().context("bad priceE8")?,
            })
        })
        .collect::<Result<Vec<_>>>()?;

    let marks = dto
        .marks
        .into_iter()
        .map(|m| -> Result<Mark> {
            Ok(Mark {
                token: parse_addr(&m.token)?,
                price_e8: m.price_e8.parse().context("bad mark priceE8")?,
                block_number: m.block_number,
            })
        })
        .collect::<Result<Vec<_>>>()?;

    Ok(ClaimInput {
        wallet: parse_addr(&dto.wallet)?,
        fills,
        marks,
        max_drawdown_bps: dto.max_drawdown_bps,
    })
}

fn main() -> Result<()> {
    dotenvy::dotenv().ok();
    sp1_sdk::utils::setup_logger();
    let args = Args::parse();

    let raw = std::fs::read_to_string(&args.input)
        .with_context(|| format!("reading {}", args.input))?;
    let dto: InputDto = serde_json::from_str(&raw)?;
    let input = build_input(dto)?;
    println!("[prove] {} fills for wallet 0x{}", input.fills.len(), hex::encode(input.wallet));

    let mut stdin = SP1Stdin::new();
    stdin.write(&input);

    let client = ProverClient::from_env();

    if args.execute_only {
        let (output, report) = client.execute(CLAIM_ELF, stdin).run()?;
        let claim = AssayClaim::abi_decode(output.as_slice(), true)?;
        println!("[prove] executed in {} cycles", report.total_instruction_count());
        print_claim(&claim);
        return Ok(());
    }

    let pk = client.setup(CLAIM_ELF)?;
    let vk = pk.verifying_key().clone();
    println!("[prove] proving (Plonk, network) ...");
    let proof = client.prove(&pk, stdin).plonk().run()?;
    client.verify(&proof, &vk, None)?;
    println!("[prove] local verify OK");

    let claim = AssayClaim::abi_decode(proof.public_values.as_slice(), true)?;
    print_claim(&claim);

    // Cross-check the anchor the guest committed against a host recompute.
    let host_anchor = compute_anchor(&input.fills);
    assert_eq!(
        claim.fillsAnchor.as_slice(),
        &host_anchor,
        "anchor mismatch host vs guest"
    );

    let artifact = ProofArtifact {
        vkey: vk.bytes32(),
        public_values: hex0x(proof.public_values.as_slice()),
        proof: hex0x(&proof.bytes()),
        summary: serde_json::json!({
            "kind": "claim",
            "wallet": format!("0x{}", hex::encode(claim.wallet)),
            "pnlBps": claim.pnlBps,
            "maxDrawdownBps": claim.maxDrawdownBps,
            "fillCount": claim.fillCount,
            "fromBlock": claim.fromBlock,
            "toBlock": claim.toBlock,
            "withinLimits": claim.withinLimits,
        }),
    };
    save_artifact(&artifact, &args.out)?;
    println!("[prove] wrote {}", args.out);
    Ok(())
}

fn print_claim(claim: &AssayClaim) {
    println!("  wallet         : 0x{}", hex::encode(claim.wallet));
    println!("  pnlBps         : {}", claim.pnlBps);
    println!("  maxDrawdownBps : {}", claim.maxDrawdownBps);
    println!("  fillCount      : {}", claim.fillCount);
    println!("  window         : {} -> {}", claim.fromBlock, claim.toBlock);
    println!("  withinLimits   : {}", claim.withinLimits);
}
