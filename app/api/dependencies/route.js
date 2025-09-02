import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function POST() {
  try {
    // Install OpenZeppelin contracts
    const { stdout, stderr } = await execPromise('cd /Users/mrbebo/Documents/Github/fintech-iti && forge install OpenZeppelin/openzeppelin-contracts@v5.0.2');
    
    console.log('Installation output:', stdout);
    
    if (stderr && !stderr.includes('Installed')) {
      console.error('Installation error:', stderr);
      return NextResponse.json({
        success: false,
        error: stderr
      });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Dependencies installed successfully'
    });
  } catch (error) {
    console.error('Error installing dependencies:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unknown error installing dependencies'
    });
  }
}