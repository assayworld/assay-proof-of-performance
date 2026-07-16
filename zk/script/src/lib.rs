//! Shared helpers for the host bins.

use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::path::Path;

/// Everything the on-chain submit call needs, serialized to JSON so the
/// deploy/call scripts (and the frontend) can consume it.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProofArtifact {
    /// program verification key, as `0x`-prefixed bytes32
    pub vkey: String,
    /// ABI-encoded public values, `0x`-prefixed
    pub public_values: String,
    /// on-chain proof bytes (Groth16), `0x`-prefixed
    pub proof: String,
    /// human-readable decoded summary (not consumed on-chain)
    pub summary: serde_json::Value,
}

pub fn save_artifact(artifact: &ProofArtifact, path: impl AsRef<Path>) -> Result<()> {
    let path = path.as_ref();
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    std::fs::write(path, serde_json::to_string_pretty(artifact)?)?;
    Ok(())
}

pub fn hex0x(bytes: &[u8]) -> String {
    format!("0x{}", hex::encode(bytes))
}
