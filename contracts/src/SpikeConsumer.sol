// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ISP1Verifier} from "@sp1-contracts/ISP1Verifier.sol";

/// @title SpikeConsumer
/// @notice Minimal contract for the ZK spike: verifies the trivial
///         "sum of 3 numbers > 0" proof on Robinhood Chain. If this passes,
///         the whole prover-network -> verifier-on-RHC path is de-risked.
contract SpikeConsumer {
    struct SpikePublic {
        int64 sum;
        bool positive;
    }

    ISP1Verifier public immutable verifier;
    bytes32 public spikeVKey;

    event SpikeVerified(int64 sum, bool positive);

    constructor(address _verifier, bytes32 _vkey) {
        verifier = ISP1Verifier(_verifier);
        spikeVKey = _vkey;
    }

    /// @notice Pure view: reverts if the proof is invalid, else returns decoded values.
    function verifySpike(bytes calldata publicValues, bytes calldata proofBytes)
        public
        view
        returns (int64 sum, bool positive)
    {
        verifier.verifyProof(spikeVKey, publicValues, proofBytes);
        SpikePublic memory p = abi.decode(publicValues, (SpikePublic));
        return (p.sum, p.positive);
    }

    /// @notice State-changing variant that emits an event (proves the tx lands).
    function submitSpike(bytes calldata publicValues, bytes calldata proofBytes) external {
        (int64 sum, bool positive) = verifySpike(publicValues, proofBytes);
        emit SpikeVerified(sum, positive);
    }
}
