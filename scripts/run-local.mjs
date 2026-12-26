import { spawn } from 'node:child_process';
import process from 'node:process';

const MODE_SERVICES = {
  dev: [
    { name: 'backend', color: '\x1b[36m', args: ['run', 'dev', '--prefix', 'backend'] },
    { name: 'dashboard', color: '\x1b[35m', args: ['run', 'dev:local', '--prefix', 'dashboard'] },
    { name: 'surokkha-shop', color: '\x1b[32m', args: ['run', 'dev', '--prefix', 'SurokkhaShop'] },
    { name: 'plexivia-store', color: '\x1b[33m', args: ['run', 'dev', '--prefix', 'PlexiviaStore'] },
  ],
  demo: [
    { name: 'dashboard:demo', color: '\x1b[35m', args: ['run', 'dev:demo', '--prefix', 'dashboard'] },
    { name: 'surokkha-shop', color: '\x1b[32m', args: ['run', 'dev', '--prefix', 'SurokkhaShop'] },
    { name: 'plexivia-store', color: '\x1b[33m', args: ['run', 'dev', '--prefix', 'PlexiviaStore'] },
  ],
};

const RESET_COLOR = '\x1b[0m';
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';

// Prefixes and prints each output line from a child process stream
const forwardStream = (stream, prefix, target) => {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`${prefix} ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer) {
      target.write(`${prefix} ${buffer}\n`);
    }
  });
};

// Spawns a single service process and wires prefixed logging and exit handling
const startService = (service, children, onExit) => {
  const prefix = `${service.color}[${service.name}]${RESET_COLOR}`;
  const child = spawn(npmCommand, service.args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    env: process.env,
  });
  forwardStream(child.stdout, prefix, process.stdout);
  forwardStream(child.stderr, prefix, process.stderr);
  child.on('exit', (code) => {
    onExit(service.name, code);
  });
  children.push(child);
};

// Launches all services for the requested mode and handles clean shutdown
const main = () => {
  const mode = process.argv[2] === 'demo' ? 'demo' : 'dev';
  const services = MODE_SERVICES[mode];
  const children = [];
  let shuttingDown = false;

  const shutdown = (exitCode = 0) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    }
    setTimeout(() => process.exit(exitCode), 300);
  };

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  for (const service of services) {
    startService(service, children, (name, code) => {
      if (!shuttingDown && code && code !== 0) {
        process.stderr.write(`[${name}] exited with code ${code}\n`);
        shutdown(code);
      }
    });
  }
};

main();
