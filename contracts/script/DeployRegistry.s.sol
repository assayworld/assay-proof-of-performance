// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console2} from "forge-std/Script.sol";
import {AssayRegistry} from "../src/AssayRegistry.sol";

/// @notice Deploys AssayRegistry pointing at an already-deployed SP1 verifier.
/// env:
///   SP1_VERIFIER_ADDRESS  - SP1 Groth16 verifier deployed on RHC
///   ASSAY_PROGRAM_VKEY    - claim program vkey (from `cargo run --bin vkey`)
///   DEPLOYER_PRIVATE_KEY  - funded deployer key
contract DeployRegistry is Script {
    function run() external {
        address verifier = vm.envAddress("SP1_VERIFIER_ADDRESS");
        bytes32 vkey = vm.envBytes32("ASSAY_PROGRAM_VKEY");
        uint256 pk = vm.envUint("DEPLOYER_PRIVATE_KEY");

        vm.startBroadcast(pk);
        AssayRegistry registry = new AssayRegistry(verifier, vkey);
        vm.stopBroadcast();

        console2.log("AssayRegistry deployed at:", address(registry));
        console2.log("  verifier:", verifier);
        console2.logBytes32(vkey);
    }
}
