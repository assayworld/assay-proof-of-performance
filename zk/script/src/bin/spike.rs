//! SPIKE prover — generates a Plonk proof of "sum of 3 numbers > 0" and writes
//! the artifact for on-chain verification on Robinhood Chain.
//!
//! Plonk is used instead of Groth16 because it uses less memory during proof generation
//! (~12GB vs ~26GB), making it feasible on a standard VPS.
//!
//! Usage:
//!   SP1_PROVER=network NETWORK_PRIVATE_KEY=... cargo run --release --bin spike
//!   # or locally (slower, no network): SP1_PROVER=cpu cargo run --release --bin spike

use alloy_sol_types::{sol, SolType};
use anyhow::Result;
use assay_script::{hex0x, save_artifact, ProofArtifact};
use sp1_sdk::{
    blocking::{Prover, ProveRequest, ProverClient},
    include_elf, Elf, HashableKey, ProvingKey, SP1Stdin,
};

pub const SPIKE_ELF: Elf = include_elf!("assay-program-spike");

sol! {
    struct SpikePublic {
        int64 sum;
        bool  positive;
    }
}

fn main() -> Result<()> {
    dotenvy::dotenv().ok();
    sp1_sdk::utils::setup_logger();

    let (a, b, c): (i64, i64, i64) = (2, 3, 5);

    let mut stdin = SP1Stdin::new();
    stdin.write(&a);
    stdin.write(&b);
    stdin.write(&c);

    let client = ProverClient::from_env();
    let pk = client.setup(SPIKE_ELF)?;
    let vk = pk.verifying_key().clone();

    println!("[spike] proving sum({a}, {b}, {c}) > 0 ...");
    let proof = client.prove(&pk, stdin).plonk().run()?;

    // Sanity-check locally before we ever pay gas on-chain.
    client.verify(&proof, &vk, None)?;
    println!("[spike] local verify OK");

    let decoded = SpikePublic::abi_decode(proof.public_values.as_slice(), true)?;

    let artifact = ProofArtifact {
        vkey: vk.bytes32(),
        public_values: hex0x(proof.public_values.as_slice()),
        proof: hex0x(&proof.bytes()),
        summary: serde_json::json!({
            "kind": "spike",
            "sum": decoded.sum,
            "positive": decoded.positive,
        }),
    };

    save_artifact(&artifact, "proofs/spike.json")?;
    println!("[spike] wrote proofs/spike.json");
    println!("[spike] vkey        = {}", artifact.vkey);
    println!("[spike] publicValues= {}", artifact.public_values);
    Ok(())
}
