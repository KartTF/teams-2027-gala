import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(process.cwd());
const teamsDir = join(root, 'teams-app');
const outZip = join(teamsDir, 'teams-2027-gala-manifest.zip');
const required = ['manifest.json', 'color.png', 'outline.png'];

for (const file of required) {
  const full = join(teamsDir, file);
  if (!existsSync(full)) {
    throw new Error(`Missing required Teams manifest file: ${full}`);
  }
}

mkdirSync(teamsDir, { recursive: true });
if (existsSync(outZip)) rmSync(outZip, { force: true });

// Package files directly at ZIP root (required by Microsoft Teams upload validation)
if (process.platform === 'win32') {
  execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${join(teamsDir, 'manifest.json')}','${join(teamsDir, 'color.png')}','${join(teamsDir, 'outline.png')}' -DestinationPath '${outZip}' -Force`,
    ],
    { stdio: 'inherit' }
  );
} else {
  execFileSync('zip', ['-j', outZip, ...required.map((f) => join(teamsDir, f))], { stdio: 'inherit' });
}

console.log(`Packaged Teams app manifest: ${outZip}`);
