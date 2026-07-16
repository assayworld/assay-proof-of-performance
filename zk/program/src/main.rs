//! ASSAY claim guest.
//!
//! PRIVATE input  = the wallet's real fills (the strategy stays hidden).
//! PUBLIC output  = the AssayClaim (PnL%, drawdown, within-limits flag, anchor).
//!
//! Proves the RESULT without revealing HOW.
#![no_main]
sp1_zkvm::entrypoint!(main);

use alloy_sol_types::SolType;
use assay_lib::{compute_anchor, compute_claim, AssayClaim, ClaimInput};

pub fn main() {
    // Read the private fills bundle.
    let input = sp1_zkvm::io::read::<ClaimInput>();

    // Bind the proof to the exact ordered list of (txHash, blockNumber).
    let anchor = compute_anchor(&input.fills);

    // Deterministic claim computation (shared with the host for testing).
    let claim = compute_claim(&input, anchor);

    // Commit the ABI-encoded claim as the public output.
    let encoded = AssayClaim::abi_encode(&claim);
    sp1_zkvm::io::commit_slice(&encoded);
}
