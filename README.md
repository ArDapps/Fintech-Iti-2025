# Fintech ITI - TokenWallet Project

This project demonstrates a simple TokenWallet smart contract with a Next.js frontend for interaction.

## Project Structure

- `src/TokenWallet.sol`: The main wallet contract that allows users to deposit and withdraw ERC20 tokens
- `src/TestToken.sol`: A simple ERC20 token for testing
- `script/DeployWallet.s.sol`: Deployment script for both contracts
- `app/wallet/page.js`: UI for interacting with the contracts

## Setup and Deployment

### Prerequisites

- [Foundry](https://book.getfoundry.sh/getting-started/installation) for smart contract development
- [Node.js](https://nodejs.org/) for the frontend

### Installation

1. Install dependencies:

```bash
# Install JavaScript dependencies
npm install

# Install Foundry dependencies
forge install
```

### Local Deployment

1. Start a local Ethereum node:

```bash
# Start Anvil (local Ethereum node)
./start-local-chain.sh
```

2. Deploy the contracts:

```bash
# Set a private key for deployment (use one of the Anvil test accounts)
export PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80

# Deploy contracts
forge script script/DeployWallet.s.sol --rpc-url http://localhost:8545 --broadcast
```

3. Start the Next.js development server:

```bash
npm run dev
```

4. Open your browser and navigate to http://localhost:3000/wallet

## Using the TokenWallet UI

1. Connect your MetaMask wallet to the local network (http://localhost:8545, Chain ID: 1337)
2. Enter the deployed contract addresses (from the deployment step)
3. Approve tokens for the wallet
4. Deposit tokens to the wallet
5. View your balance
6. Withdraw tokens when needed

## Contract Functions

### TokenWallet

- `deposit(uint256 amount)`: Deposit tokens into the wallet
- `withdraw(uint256 amount)`: Withdraw tokens from the wallet
- `getBalance()`: Get your current token balance in the wallet

### TestToken

- `mint(address to, uint256 amount)`: Mint new tokens (for testing)

## License

MIT
