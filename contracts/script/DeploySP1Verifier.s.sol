// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {SP1Verifier} from "@sp1-contracts/v6.1.0/SP1VerifierGroth16.sol";

/// @notice Deploys the SP1 Groth16 verifier (v6.1.0) on Robinhood Chain.
///         RHC has no canonical Succinct gateway, so we deploy our own. This
///         version matches sp1-sdk 6.1.x proofs.
/// env:
///   DEPLOYER_PRIVATE_KEY - funded deployer key
contract DeploySP1Verifier is Script {
    function run() external {
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(pk);
        SP1Verifier verifier = new SP1Verifier();
        vm.stopBroadcast();
        console2.log("SP1Verifier (v6.1.0 Groth16) deployed at:", address(verifier));
    }
}
