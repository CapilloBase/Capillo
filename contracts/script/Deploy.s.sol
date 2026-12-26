// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Venue} from "../src/Venue.sol";

interface Vm {
    function envAddress(string calldata name) external returns (address);
    function startBroadcast(address signer) external;
    function stopBroadcast() external;
}

contract DeployCapilloScaffold {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    event ScaffoldDeployed(address indexed venue);

    function run() external returns (Venue venue) {
        vm.startBroadcast(vm.envAddress("DEPLOYER_ADDRESS"));
        venue = new Venue();
        vm.stopBroadcast();
        emit ScaffoldDeployed(address(venue));
    }
}
