//! SPIKE guest — the trivial de-risking program.
//!
//! "sum of 3 numbers > 0". Its only job is to prove that the whole ZK pipeline
//! works end-to-end on Robinhood Chain: prover network -> proof -> verifier
//! contract deployed on RHC -> on-chain verify passes. No business logic here on
//! purpose, so a failure points at infra, not at the claim math.
#![no_main]
sp1_zkvm::entrypoint!(main);

use alloy_sol_types::{sol, SolType};

sol! {
    struct SpikePublic {
        int64 sum;
        bool  positive;
    }
}

pub fn main() {
    let a = sp1_zkvm::io::read::<i64>();
    let b = sp1_zkvm::io::read::<i64>();
    let c = sp1_zkvm::io::read::<i64>();

    let sum = a.saturating_add(b).saturating_add(c);
    let out = SpikePublic {
        sum,
        positive: sum > 0,
    };

    let encoded = SpikePublic::abi_encode(&out);
    sp1_zkvm::io::commit_slice(&encoded);
}
