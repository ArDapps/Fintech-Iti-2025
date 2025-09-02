// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Test, console} from "forge-std/Test.sol";
import {TokenWallet} from "../src/TokenWallet.sol";

contract TokenWalletTest is Test {
    TokenWallet public wallet;
    TestToken public token;

    function setUp() public {
        token = new TestToken(1_000_000 * 10**18);
        wallet = new TokenWallet(address(token));
    }

    function test_Increment() public {
        counter.increment();
        assertEq(counter.number(), 1);
    }

    function testFuzz_SetNumber(uint256 x) public {
        counter.setNumber(x);
        assertEq(counter.number(), x);
    }
}
