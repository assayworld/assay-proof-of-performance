// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {AssayRegistry, IFillsAnchorChecker} from "../src/AssayRegistry.sol";
import {MockSP1Verifier} from "./mocks/MockSP1Verifier.sol";

contract RejectingChecker is IFillsAnchorChecker {
    function verifyAnchor(address, bytes32, uint64, uint64) external pure returns (bool) {
        return false;
    }
}

contract AssayRegistryTest is Test {
    MockSP1Verifier verifier;
    AssayRegistry registry;

    bytes32 constant VKEY = bytes32(uint256(0x1234));
    address constant AGENT = address(0xA11CE);

    function setUp() public {
        verifier = new MockSP1Verifier();
        registry = new AssayRegistry(address(verifier), VKEY);
    }

    function _encodeClaim(
        address wallet,
        int64 pnlBps,
        uint64 maxDdBps,
        bool withinLimits
    ) internal pure returns (bytes memory) {
        AssayRegistry.AssayClaim memory c = AssayRegistry.AssayClaim({
            wallet: wallet,
            pnlBps: pnlBps,
            maxDrawdownBps: maxDdBps,
            fillCount: 42,
            fromBlock: 100,
            toBlock: 200,
            withinLimits: withinLimits,
            fillsAnchor: keccak256("anchor")
        });
        return abi.encode(c);
    }

    function test_submitClaim_recordsLeaderboardRow() public {
        bytes memory pv = _encodeClaim(AGENT, 2000, 1500, true);
        registry.submitClaim(pv, hex"");

        (
            int64 pnlBps,
            uint64 maxDd,
            uint32 fillCount,
            uint64 fromBlock,
            uint64 toBlock,
            bool withinLimits,
            bytes32 anchor,
            uint64 provedAt,
            bool exists
        ) = registry.latest(AGENT);

        assertEq(pnlBps, 2000);
        assertEq(maxDd, 1500);
        assertEq(fillCount, 42);
        assertEq(fromBlock, 100);
        assertEq(toBlock, 200);
        assertTrue(withinLimits);
        assertEq(anchor, keccak256("anchor"));
        assertGt(provedAt, 0);
        assertTrue(exists);
        assertEq(registry.walletsCount(), 1);
    }

    function test_submitClaim_revertsWhenProofRejected() public {
        verifier.setShouldReject(true);
        bytes memory pv = _encodeClaim(AGENT, 2000, 1500, true);
        vm.expectRevert(MockSP1Verifier.MockProofRejected.selector);
        registry.submitClaim(pv, hex"");
    }

    function test_submitClaim_revertsWhenAnchorRejected() public {
        registry.setAnchorChecker(address(new RejectingChecker()));
        bytes memory pv = _encodeClaim(AGENT, 2000, 1500, true);
        vm.expectRevert(AssayRegistry.AnchorRejected.selector);
        registry.submitClaim(pv, hex"");
    }

    function test_updatesSameWalletWithoutDuplicating() public {
        registry.submitClaim(_encodeClaim(AGENT, 1000, 500, true), hex"");
        registry.submitClaim(_encodeClaim(AGENT, 3000, 800, true), hex"");
        assertEq(registry.walletsCount(), 1);
        (int64 pnlBps,,,,,,,,) = registry.latest(AGENT);
        assertEq(pnlBps, 3000);
    }

    function test_leaderboardPagination() public {
        for (uint160 i = 1; i <= 5; i++) {
            registry.submitClaim(_encodeClaim(address(i), int64(int160(i)) * 100, 100, true), hex"");
        }
        (address[] memory addrs, AssayRegistry.Record[] memory rows) = registry.leaderboard(0, 3);
        assertEq(addrs.length, 3);
        assertEq(rows.length, 3);

        (address[] memory addrs2,) = registry.leaderboard(3, 10);
        assertEq(addrs2.length, 2);

        (address[] memory addrs3,) = registry.leaderboard(99, 10);
        assertEq(addrs3.length, 0);
    }

    function test_onlyOwnerCanSetVKey() public {
        vm.prank(address(0xBEEF));
        vm.expectRevert(AssayRegistry.NotOwner.selector);
        registry.setVKey(bytes32(uint256(9)));

        registry.setVKey(bytes32(uint256(9)));
        assertEq(registry.assayProgramVKey(), bytes32(uint256(9)));
    }
}
