// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Venue} from "../src/Venue.sol";

contract VenueTest {
    function testConstructorRecordsDeployerAsOwner() public {
        Venue venue = new Venue();
        require(venue.owner() == address(this), "owner mismatch");
    }
}
