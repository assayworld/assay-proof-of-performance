//! Shared, deterministic claim logic used by BOTH the ZK guest and the host.
//!
//! Keeping the computation here (not in the guest) means we can unit-test it on
//! the host with `cargo test` without proving, and the guest just calls into it.
//!
//! Fixed-point convention: prices are scaled by 1e8 (`priceE8`). Results are in
//! basis points (bps): 100 bps = 1%.

use alloy_sol_types::sol;
use serde::{Deserialize, Serialize};

pub const PRICE_SCALE: i128 = 100_000_000; // 1e8
pub const BPS_SCALE: i128 = 10_000; // 1 = 0.01%

sol! {
    /// PUBLIC output of the proof. Decoded on-chain from `publicValues`.
    /// The individual fills (strategy) stay private; only these results are revealed.
    struct AssayClaim {
        address wallet;
        int64  pnlBps;
        uint64 maxDrawdownBps;
        uint32 fillCount;
        uint64 fromBlock;
        uint64 toBlock;
        bool   withinLimits;
        bytes32 fillsAnchor;
    }
}

/// A single normalized fill — PRIVATE input to the guest.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Fill {
    pub token: [u8; 20],
    pub tx_hash: [u8; 32],
    pub block_number: u64,
    pub timestamp: u64,
    /// true = BUY, false = SELL
    pub is_buy: bool,
    /// quantity in base units (positive)
    pub qty: u128,
    /// execution price scaled by 1e8
    pub price_e8: u128,
}

/// Latest mark price per token (scaled 1e8) to value the open position at `to_block`.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Mark {
    pub token: [u8; 20],
    pub price_e8: u128,
    pub block_number: u64,
}

/// Everything the guest needs, committed together and hashed for the anchor.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClaimInput {
    pub wallet: [u8; 20],
    pub fills: Vec<Fill>,
    pub marks: Vec<Mark>,
    pub max_drawdown_bps: u64,
}

/// Deterministic anchor preimage. Built identically on host + guest so the
/// keccak256 over it matches byte-for-byte.
pub fn anchor_preimage(fills: &[Fill]) -> Vec<u8> {
    let mut buf = Vec::with_capacity(fills.len() * 40);
    for f in fills {
        buf.extend_from_slice(&f.tx_hash);
        buf.extend_from_slice(&f.block_number.to_be_bytes());
    }
    buf
}

/// keccak256 over the anchor preimage. Uses `alloy-primitives`, which SP1 patches
/// to a precompile inside the guest — so this is cheap and identical on both sides.
pub fn compute_anchor(fills: &[Fill]) -> [u8; 32] {
    alloy_primitives::keccak256(anchor_preimage(fills)).0
}

/// The core computation. Pure, deterministic, host- and guest-identical.
///
/// `fills_anchor` must be computed by the caller (keccak256 of `anchor_preimage`)
/// because keccak lives in the guest's precompile / sol-types on the host.
pub fn compute_claim(input: &ClaimInput, fills_anchor: [u8; 32]) -> AssayClaim {
    let mut cash: i128 = 0; // signed, scaled by 1e8 (price units)
    let mut positions: Vec<(PositionKey, i128)> = Vec::new();

    let mut from_block = u64::MAX;
    let mut to_block = 0u64;

    // Equity curve peak/trough tracking for drawdown.
    let mut peak_equity: i128 = 0;
    let mut max_dd_bps: i128 = 0;
    let mut initialized_peak = false;

    for f in &input.fills {
        from_block = from_block.min(f.block_number);
        to_block = to_block.max(f.block_number);

        let notional = (f.qty as i128) * (f.price_e8 as i128) / PRICE_SCALE;
        if f.is_buy {
            cash -= notional;
            add_position(&mut positions, f.token, f.qty as i128);
        } else {
            cash += notional;
            add_position(&mut positions, f.token, -(f.qty as i128));
        }

        // Mark-to-market equity at this fill's price for open positions.
        let equity = cash + mark_positions(&positions, &input.marks);
        if !initialized_peak {
            peak_equity = equity;
            initialized_peak = true;
        }
        peak_equity = peak_equity.max(equity);
        if peak_equity > 0 {
            let dd = (peak_equity - equity) * BPS_SCALE / peak_equity;
            max_dd_bps = max_dd_bps.max(dd);
        }
    }

    let final_equity = cash + mark_positions(&positions, &input.marks);

    // PnL relative to peak capital deployed (abs of most-negative cash = capital in).
    let capital_in = deployed_capital(&input.fills);
    let pnl_bps = if capital_in > 0 {
        final_equity * BPS_SCALE / capital_in
    } else {
        0
    };

    let within = (max_dd_bps as u64) <= input.max_drawdown_bps;

    AssayClaim {
        wallet: input.wallet.into(),
        pnlBps: clamp_i64(pnl_bps),
        maxDrawdownBps: max_dd_bps.max(0) as u64,
        fillCount: input.fills.len() as u32,
        fromBlock: if from_block == u64::MAX { 0 } else { from_block },
        toBlock: to_block,
        withinLimits: within,
        fillsAnchor: fills_anchor.into(),
    }
}

pub type PositionKey = [u8; 20];

fn add_position(positions: &mut Vec<(PositionKey, i128)>, token: [u8; 20], delta: i128) {
    for p in positions.iter_mut() {
        if p.0 == token {
            p.1 += delta;
            return;
        }
    }
    positions.push((token, delta));
}

fn mark_positions(positions: &[(PositionKey, i128)], marks: &[Mark]) -> i128 {
    let mut total = 0i128;
    for (token, qty) in positions {
        if *qty == 0 {
            continue;
        }
        if let Some(m) = marks.iter().find(|m| &m.token == token) {
            total += qty * (m.price_e8 as i128) / PRICE_SCALE;
        }
    }
    total
}

/// Peak capital deployed = max cumulative net cash outflow.
fn deployed_capital(fills: &[Fill]) -> i128 {
    let mut cash = 0i128;
    let mut max_out = 0i128;
    for f in fills {
        let notional = (f.qty as i128) * (f.price_e8 as i128) / PRICE_SCALE;
        if f.is_buy {
            cash -= notional;
        } else {
            cash += notional;
        }
        max_out = max_out.max(-cash);
    }
    max_out.max(1)
}

fn clamp_i64(v: i128) -> i64 {
    if v > i64::MAX as i128 {
        i64::MAX
    } else if v < i64::MIN as i128 {
        i64::MIN
    } else {
        v as i64
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn addr(b: u8) -> [u8; 20] {
        [b; 20]
    }

    #[test]
    fn profitable_round_trip() {
        // Buy 10 @ $100, sell 10 @ $120  => +20% on deployed capital.
        let fills = vec![
            Fill {
                token: addr(1),
                tx_hash: [1u8; 32],
                block_number: 100,
                timestamp: 0,
                is_buy: true,
                qty: 10,
                price_e8: (100 * PRICE_SCALE) as u128,
            },
            Fill {
                token: addr(1),
                tx_hash: [2u8; 32],
                block_number: 110,
                timestamp: 1,
                is_buy: false,
                qty: 10,
                price_e8: (120 * PRICE_SCALE) as u128,
            },
        ];
        let input = ClaimInput {
            wallet: addr(9),
            fills,
            marks: vec![],
            max_drawdown_bps: 5000,
        };
        let claim = compute_claim(&input, [0u8; 32]);
        assert_eq!(claim.pnlBps, 2000); // +20.00%
        assert_eq!(claim.fillCount, 2);
        assert!(claim.withinLimits);
        assert_eq!(claim.fromBlock, 100);
        assert_eq!(claim.toBlock, 110);
    }

    #[test]
    fn anchor_is_order_sensitive() {
        let a = Fill {
            token: addr(1),
            tx_hash: [1u8; 32],
            block_number: 1,
            timestamp: 0,
            is_buy: true,
            qty: 1,
            price_e8: PRICE_SCALE as u128,
        };
        let b = Fill {
            token: addr(1),
            tx_hash: [2u8; 32],
            block_number: 2,
            timestamp: 0,
            is_buy: true,
            qty: 1,
            price_e8: PRICE_SCALE as u128,
        };
        assert_ne!(
            anchor_preimage(&[a.clone(), b.clone()]),
            anchor_preimage(&[b, a])
        );
    }
}
