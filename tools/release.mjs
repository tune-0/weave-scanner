// Release helper: one command keeps package.json and the service-worker cache name in step.
//   npm run release -- patch      (or minor, major)
// Bumping the cache name is what makes installed copies download the new files.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** "1.1.0" + "patch" -> "1.1.1" */
export function bumpVersion(version, kind = 'patch') {
  const [major, minor, patch] = version.split('.').map(Number);
  if (![major, minor, patch].every(Number.isInteger)) throw new Error(`Not a version: ${version}`);
  if (kind === 'major') return `${major + 1}.0.0`;
  if (kind === 'minor') return `${major}.${minor + 1}.0`;
  if (kind === 'patch') return `${major}.${minor}.${patch + 1}`;
  throw new Error(`Use patch, minor or major (got "${kind}")`);
}

/** Replace the number in CACHE_VERSION = 'weave-scanner-v17' with the next one. */
export function bumpCacheVersion(swText) {
  const pattern = /(const CACHE_VERSION = 'weave-scanner-v)(\d+)(')/;
  if (!pattern.test(swText)) throw new Error('CACHE_VERSION not found in sw.js');
  return swText.replace(pattern, (_, before, number, after) => `${before}${Number(number) + 1}${after}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const packagePath = `${root}package.json`;
  const swPath = `${root}sw.js`;
  const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
  const next = bumpVersion(pkg.version, process.argv[2] ?? 'patch');
  const sw = bumpCacheVersion(readFileSync(swPath, 'utf8'));
  writeFileSync(packagePath, `${JSON.stringify({ ...pkg, version: next }, null, 2)}\n`);
  writeFileSync(swPath, sw);
  console.log(`Version ${pkg.version} -> ${next}, and the cache name in sw.js was bumped. Commit and deploy.`);
}
