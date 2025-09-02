import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function POST() {
  try {
    // First install dependencies
    console.log('Installing dependencies...');
    await execPromise('cd /Users/mrbebo/Documents/Github/fintech-iti && forge install OpenZeppelin/openzeppelin-contracts@v5.0.2');
    
    // Then compile contracts with Forge
    console.log('Compiling contracts...');
    const { stdout, stderr } = await execPromise('cd /Users/mrbebo/Documents/Github/fintech-iti && forge build --skip-script-check');
    
    console.log('Compilation output:', stdout);
    
    if (stderr && !stderr.includes('Compiled')) {
      console.error('Compilation error:', stderr);
      return NextResponse.json({
        success: false,
        error: stderr
      });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Contracts compiled successfully'
    });
  } catch (error) {
    console.error('Error compiling contracts:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unknown error compiling contracts'
    });
  }
}

export async function GET() {
  return NextResponse.json({ 
    message: 'Use POST to compile contracts' 
  });
}