import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const serviceWorker = readFileSync(new URL('sw.js', root), 'utf8');

function listModules(folder) {
  return readdirSync(new URL(`src/${folder}/`, root))
    .filter((name) => name.endsWith('.js'))
    .map((name) => `src/${folder}/${name}`);
}

test('every file under src/ is listed in the service worker PRECACHE', () => {
  const missing = [...listModules('app'), ...listModules('engine')].filter((path) => !serviceWorker.includes(`'${path}'`));
  assert.deepEqual(missing, [], `Add these to PRECACHE in sw.js: ${missing.join(', ')}`);
});

test('every file listed in PRECACHE exists', () => {
  const listed = [...serviceWorker.matchAll(/^\s+'([^']+)',$/gm)].map((match) => match[1]).filter((path) => path !== './');
  const missing = listed.filter((path) => {
    try {
      readFileSync(new URL(path, root));
      return false;
    } catch {
      return true;
    }
  });
  assert.deepEqual(missing, []);
});
