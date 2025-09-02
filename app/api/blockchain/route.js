import { NextResponse } from 'next/server';
import { spawn } from 'child_process';

let anvilProcess = null;

export async function POST() {
  try {
    // Kill any existing process
    if (anvilProcess) {
      anvilProcess.kill();
    }

    // Start a new Anvil process
    anvilProcess = spawn('anvil', ['--chain-id', '1337', '--block-time', '2'], {
      detached: true
    });

    // Log output for debugging
    anvilProcess.stdout.on('data', (data) => {
      console.log(`Anvil stdout: ${data}`);
    });

    anvilProcess.stderr.on('data', (data) => {
      console.error(`Anvil stderr: ${data}`);
    });

    // Wait a bit to ensure Anvil has started
    await new Promise(resolve => setTimeout(resolve, 2000));

    return NextResponse.json({
      success: true,
      message: 'Local blockchain started successfully'
    });
  } catch (error) {
    console.error('Error starting blockchain:', error);
    return NextResponse.json({
      success: false,
      error: error.message || 'Unknown error starting blockchain'
    });
  }
}

export async function GET() {
  // Check if Anvil is running
  const isRunning = anvilProcess !== null && !anvilProcess.killed;
  
  return NextResponse.json({
    success: true,
    isRunning
  });
}