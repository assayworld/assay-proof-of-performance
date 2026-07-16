// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {SpikeConsumer} from "../src/SpikeConsumer.sol";

/// @notice Deploys the SpikeConsumer for the ZK go/no-go on RHC testnet.
/// env:
///   SP1_VERIFIER_ADDRESS - SP1 Groth16 verifier deployed on RHC
///   SPIKE_VKEY           - spike program vkey (from `cargo run --bin vkey`)
///   DEPLOYER_PRIVATE_KEY - funded deployer key
contract DeploySpike is Script {
    function run() external {
        address verifier = vm.envAddress("SP1_VERIFIER_ADDRESS");
        bytes32 vkey = vm.envBytes32("SPIKE_VKEY");
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(pk);
        SpikeConsumer consumer = new SpikeConsumer(verifier, vkey);
        vm.stopBroadcast();

        console2.log("SpikeConsumer deployed at:", address(consumer));
    }
}
