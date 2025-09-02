// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {console} from "forge-std/console.sol";
import {TestToken} from "../src/TestToken.sol";
import {TokenWallet} from "../src/TokenWallet.sol";

contract DeployWallet is Script {
    function run() external {
        // Use the provided private key for Sepolia
        uint256 deployerPrivateKey = 0x5c38473823f5dd1bb32778a12803e3ab961f3e8e19fc3094da10eb7c9955781d;
        vm.startBroadcast(deployerPrivateKey);

        // Deploy the test token with 1,000,000 tokens (with 18 decimals)
        TestToken token = new TestToken(1_000_000 * 10**18);
        
        // Deploy the token wallet with the token address
        TokenWallet wallet = new TokenWallet(address(token));
        
        // Mint additional 10,000 tokens to the deployer
        token.mint(msg.sender, 10_000 * 10**18);
        
        vm.stopBroadcast();

        // Log the addresses for easy access
        console.log("TestToken deployed at:", address(token));
        console.log("TokenWallet deployed at:", address(wallet));
    }
}