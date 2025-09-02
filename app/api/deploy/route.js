import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function POST() {
  try {
    // Execute the forge script to deploy contracts
    const { stdout, stderr } = await execPromise('cd /Users/mrbebo/Documents/Github/fintech-iti && forge script script/DeployWallet.s.sol:DeployWallet --rpc-url http://localhost:8545 --broadcast --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80');
    
    // Parse the output to extract contract addresses
    const testTokenMatch = stdout.match(/TestToken deployed at: (0x[a-fA-F0-9]{40})/);
    const tokenWalletMatch = stdout.match(/TokenWallet deployed at: (0x[a-fA-F0-9]{40})/);
    
    if (testTokenMatch && tokenWalletMatch) {
      return NextResponse.json({
        success: true,
        testTokenAddress: testTokenMatch[1],
        tokenWalletAddress: tokenWalletMatch[1]
      });
    } else {
      console.error('Could not find contract addresses in output:', stdout);
      return NextResponse.json({
        success: false,
        error: 'Could not find contract addresses in deployment output'
      });
    }
  } catch (error) {
    console.error('Deployment error:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unknown error during deployment'
    });
  }
}