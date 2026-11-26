import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const procs = [
  spawn(npmCmd, ['--prefix', 'server', 'run', 'dev'], { stdio: 'inherit', shell: isWindows }),
  spawn(npmCmd, ['--prefix', 'client', 'run', 'dev'], { stdio: 'inherit', shell: isWindows }),
];

function shutdown(signal) {
  for (const child of procs) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
