import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

// Copy the Entra app ID into the manifest so an admin can review its permissions in Teams admin center
const { clientId } = JSON.parse(readFileSync(join(root, 'public', 'teams-config.json'), 'utf8'));
if (clientId) {
  const manifestPath = join(teamsDir, 'manifest.json');
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.webApplicationInfo = { id: clientId, resource: `api://karttf.github.io/${clientId}` };
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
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
