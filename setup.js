// Runs automatically before "npm start" and "npm run demo".
// First run: installs packages (if any) and creates .env. Later runs: only quick checks.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { constants, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 9)) {
  console.error(`Node.js 22.9 or newer is needed. This computer has ${process.version}.`);
  process.exit(1);
}

const STAMP = 'node_modules/.setup-hash';
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const packagesHash = () =>
  createHash('sha256').update(read('package.json') + read('package-lock.json')).digest('hex');

const firstRun = !existsSync('.env');
if (firstRun) console.log('\nFirst-time setup');

const pkg = JSON.parse(read('package.json'));
const count = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).length;
if (count === 0) {
  if (firstRun) console.log('  [1/2] Packages: none needed');
} else if (read(STAMP) !== packagesHash()) {
  console.log(`Installing packages (${count})...`);
  const command = existsSync('package-lock.json') ? 'ci' : 'install';
  const npm = process.env.npm_execpath; // set by npm; avoids Windows npm.cmd problems
  const result = npm
    ? spawnSync(process.execPath, [npm, command], { stdio: 'inherit' })
    : spawnSync(`npm ${command}`, { stdio: 'inherit', shell: true });
  if (result.status !== 0) {
    console.error('Package installation failed. See the npm message above, then run npm start again.');
    process.exit(1);
  }
  writeFileSync(STAMP, packagesHash());
  console.log('Packages installed.');
}

if (firstRun) {
  copyFileSync('.env.example', '.env', constants.COPYFILE_EXCL);
  console.log('  [2/2] Settings: created .env');
  console.log('Setup complete.\n');
}

if (process.env.npm_lifecycle_event !== 'predemo') {
  const env = read('.env');
  const missing = ['SAP_URL', 'SAP_USER', 'SAP_PASSWORD'].filter(
    (name) => !process.env[name] && !new RegExp(`^\\s*${name}\\s*=[ \\t]*\\S`, 'm').test(env),
  );
  if (missing.length) {
    console.log(`ACTION NEEDED: fill in ${missing.join(', ')} in .env, then stop (Ctrl+C) and run npm start again.\n`);
  }
}
