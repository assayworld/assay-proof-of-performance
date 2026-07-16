// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {SP1Verifier} from "@sp1-contracts/v6.1.0/SP1VerifierPlonk.sol";

/// @notice Deploys the SP1 Plonk verifier (v6.1.0) on Robinhood Chain.
/// env:
///   DEPLOYER_PRIVATE_KEY - funded deployer key
contract DeploySP1PlonkVerifier is Script {
    function run() external {
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(pk);
        SP1Verifier verifier = new SP1Verifier();
        vm.stopBroadcast();
        console2.log("SP1Verifier (v6.1.0 Plonk) deployed at:", address(verifier));
    }
}
