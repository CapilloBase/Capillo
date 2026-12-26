// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @notice Temporary Foundry scaffold. This is not a Capillo trading venue.
contract Venue {
    address public immutable owner;

    constructor() {
        owner = msg.sender;
    }
}
