// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ISP1Verifier} from "@sp1-contracts/ISP1Verifier.sol";

/// @notice Test double for the SP1 verifier. Reverts when `shouldReject` is set,
///         otherwise accepts any proof.
contract MockSP1Verifier is ISP1Verifier {
    bool public shouldReject;

    error MockProofRejected();

    function setShouldReject(bool v) external {
        shouldReject = v;
    }

    function verifyProof(bytes32, bytes calldata, bytes calldata) external view {
        if (shouldReject) revert MockProofRejected();
    }
}
