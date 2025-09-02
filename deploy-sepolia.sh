#!/bin/bash

# Deploy to Sepolia
echo "Deploying contracts to Sepolia..."
forge script script/DeployWallet.s.sol \
  --rpc-url https://eth-sepolia.public.blastapi.io \
  --broadcast \
  -vvvv