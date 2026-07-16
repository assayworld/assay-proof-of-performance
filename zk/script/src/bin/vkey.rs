//! Prints the verification keys (bytes32) for both guest programs.
//! Wire the claim vkey into `.env` (ASSAY_PROGRAM_VKEY) and the registry.

use sp1_sdk::{
    blocking::{Prover, ProverClient},
    include_elf, Elf, HashableKey, ProvingKey,
};

pub const CLAIM_ELF: Elf = include_elf!("assay-program");
pub const SPIKE_ELF: Elf = include_elf!("assay-program-spike");

fn main() {
    dotenvy::dotenv().ok();
    let client = ProverClient::from_env();

    let claim_pk = client.setup(CLAIM_ELF).expect("setup claim program");
    let spike_pk = client.setup(SPIKE_ELF).expect("setup spike program");

    println!("claim program vkey: {}", claim_pk.verifying_key().bytes32());
    println!("spike program vkey: {}", spike_pk.verifying_key().bytes32());
}
