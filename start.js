import { spawn } from 'child_process';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';
const nodeCmd = isWindows ? 'node.exe' : 'node';
const targetPort = process.env.PORT || '3058';

console.log('====================================================');
console.log(`  FireSafe 360 - Detection & Environmental Monitoring`);
console.log(`  Local UI:        http://localhost:5173/`);
console.log(`  Local Backend:   http://localhost:${targetPort}/`);

const nets = os.networkInterfaces();
for (const name of Object.keys(nets)) {
  for (const net of nets[name]) {
    if (net.family === 'IPv4' && !net.internal) {
      console.log(`  Network UI:      http://${net.address}:5173/ (${name})`);
      console.log(`  Network Backend: http://${net.address}:${targetPort}/ (${name})`);
    }
  }
}
console.log('====================================================');

// 1. Launch Backend API + Web Console Server on Port 3058 (0.0.0.0) with hot-reload
const backend = spawn(nodeCmd, ['--watch', 'backend/src/server.js'], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname,
  env: { ...process.env, PORT: targetPort }
});

// 2. Launch Frontend Dev Server (Exposed to Network via --host 0.0.0.0)
const frontend = spawn(npmCmd, ['--prefix', 'frontend', 'run', 'dev', '--', '--host'], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname,
  env: { ...process.env, PORT: targetPort }
});

const cleanup = () => {
  console.log('\nStopping FireSafe 360 services...');
  try {
    backend.kill();
    frontend.kill();
  } catch (e) {}
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
