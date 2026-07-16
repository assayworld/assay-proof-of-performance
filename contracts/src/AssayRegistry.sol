// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ISP1Verifier} from "@sp1-contracts/ISP1Verifier.sol";

/// @title AssayRegistry
/// @notice On-chain registry of ZK-verified proof-of-performance claims for
///         trading agents on Robinhood Chain. A claim proves a RESULT
///         (PnL %, drawdown, within-limits) over real RHC fills without
///         revealing the underlying strategy.
/// @dev The claim struct MUST match `AssayClaim` committed by the SP1 guest.
contract AssayRegistry {
    /// @dev Mirror of the guest's `sol! { struct AssayClaim }`.
    struct AssayClaim {
        address wallet;
        int64 pnlBps;
        uint64 maxDrawdownBps;
        uint32 fillCount;
        uint64 fromBlock;
        uint64 toBlock;
        bool withinLimits;
        bytes32 fillsAnchor;
    }

    /// @dev Stored leaderboard row.
    struct Record {
        int64 pnlBps;
        uint64 maxDrawdownBps;
        uint32 fillCount;
        uint64 fromBlock;
        uint64 toBlock;
        bool withinLimits;
        bytes32 fillsAnchor;
        uint64 provedAt;
        bool exists;
    }

    /// @notice SP1 verifier (or verifier gateway) deployed on RHC.
    ISP1Verifier public immutable verifier;

    /// @notice Verification key of the ASSAY claim program. Upgradeable so the
    ///         program can be improved / bumped to a newer SP1 version.
    bytes32 public assayProgramVKey;

    address public owner;

    /// @notice Optional anchoring checker. If set, it must confirm that the
    ///         proof's `fillsAnchor` corresponds to real on-chain RHC fills for
    ///         the wallet before a claim is accepted. This is the crux binding.
    IFillsAnchorChecker public anchorChecker;

    mapping(address => Record) public latest;
    address[] private _wallets;

    event ClaimProved(
        address indexed wallet,
        int64 pnlBps,
        uint64 maxDrawdownBps,
        uint32 fillCount,
        uint64 fromBlock,
        uint64 toBlock,
        bool withinLimits,
        bytes32 fillsAnchor
    );
    event VKeyUpdated(bytes32 indexed newVKey);
    event AnchorCheckerUpdated(address indexed checker);
    event OwnershipTransferred(address indexed from, address indexed to);

    error NotOwner();
    error AnchorRejected();
    error ZeroAddress();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(address _verifier, bytes32 _vkey) {
        if (_verifier == address(0)) revert ZeroAddress();
        verifier = ISP1Verifier(_verifier);
        assayProgramVKey = _vkey;
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /// @notice Verify a proof and record the claim on the leaderboard.
    /// @param publicValues ABI-encoded `AssayClaim` committed by the guest.
    /// @param proofBytes   SP1 Groth16 proof bytes.
    function submitClaim(bytes calldata publicValues, bytes calldata proofBytes) external {
        // 1. ZK check: the numbers really are the output of the ASSAY program.
        verifier.verifyProof(assayProgramVKey, publicValues, proofBytes);

        // 2. Decode the public claim.
        AssayClaim memory c = abi.decode(publicValues, (AssayClaim));

        // 3. Anchoring: bind to REAL RHC fills (the crux). Optional in v1 while
        //    no ZK coprocessor supports RHC; a checker can be attached later.
        if (address(anchorChecker) != address(0)) {
            bool ok = anchorChecker.verifyAnchor(c.wallet, c.fillsAnchor, c.fromBlock, c.toBlock);
            if (!ok) revert AnchorRejected();
        }

        // 4. Record.
        if (!latest[c.wallet].exists) {
            _wallets.push(c.wallet);
        }
        latest[c.wallet] = Record({
            pnlBps: c.pnlBps,
            maxDrawdownBps: c.maxDrawdownBps,
            fillCount: c.fillCount,
            fromBlock: c.fromBlock,
            toBlock: c.toBlock,
            withinLimits: c.withinLimits,
            fillsAnchor: c.fillsAnchor,
            provedAt: uint64(block.timestamp),
            exists: true
        });

        emit ClaimProved(
            c.wallet,
            c.pnlBps,
            c.maxDrawdownBps,
            c.fillCount,
            c.fromBlock,
            c.toBlock,
            c.withinLimits,
            c.fillsAnchor
        );
    }

    // ------- Views (leaderboard) -------

    function walletsCount() external view returns (uint256) {
        return _wallets.length;
    }

    /// @notice Paginated leaderboard rows (unsorted; UI sorts by pnlBps).
    function leaderboard(uint256 start, uint256 count)
        external
        view
        returns (address[] memory addrs, Record[] memory rows)
    {
        uint256 n = _wallets.length;
        if (start >= n) {
            return (new address[](0), new Record[](0));
        }
        uint256 end = start + count;
        if (end > n) end = n;
        uint256 len = end - start;
        addrs = new address[](len);
        rows = new Record[](len);
        for (uint256 i = 0; i < len; i++) {
            address w = _wallets[start + i];
            addrs[i] = w;
            rows[i] = latest[w];
        }
    }

    // ------- Admin -------

    function setVKey(bytes32 newVKey) external onlyOwner {
        assayProgramVKey = newVKey;
        emit VKeyUpdated(newVKey);
    }

    function setAnchorChecker(address checker) external onlyOwner {
        anchorChecker = IFillsAnchorChecker(checker);
        emit AnchorCheckerUpdated(checker);
    }

    function transferOwnership(address to) external onlyOwner {
        if (to == address(0)) revert ZeroAddress();
        emit OwnershipTransferred(owner, to);
        owner = to;
    }
}

/// @notice Pluggable anchoring verifier — the crux binding to real RHC fills.
///         v1 fallback: an attester / light-client / (future) ZK coprocessor
///         that confirms `fillsAnchor` matches the wallet's real fills in
///         [fromBlock, toBlock].
interface IFillsAnchorChecker {
    function verifyAnchor(
        address wallet,
        bytes32 fillsAnchor,
        uint64 fromBlock,
        uint64 toBlock
    ) external view returns (bool);
}
