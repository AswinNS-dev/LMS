import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';

function startProcess(label, args) {
  const command = isWindows ? 'cmd.exe' : 'npm';
  const commandArgs = isWindows ? ['/c', 'npm', ...args] : args;

  const child = spawn(command, commandArgs, {
    stdio: 'inherit',
  });

  child.on('error', (err) => {
    console.error(`[${label}] Failed to start:`, err.message);
  });

  return child;
}

console.log('Starting TETRAVATE LMS (Backend + Frontend)...');

const backend = startProcess('BACKEND', ['--prefix', 'backend', 'run', 'dev']);
const frontend = startProcess('FRONTEND', ['--prefix', 'frontend', 'run', 'dev']);

function shutdown() {
  backend.kill('SIGINT');
  frontend.kill('SIGINT');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
