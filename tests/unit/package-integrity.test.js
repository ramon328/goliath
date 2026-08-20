import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@jest/globals';

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'node_modules' || entry.name === '.git') return [];
    const path = resolve(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return ['.js', '.ts'].includes(extname(entry.name)) ? [path] : [];
  });
}

test('package uses the published Camoufox runtime and ships its CLI', () => {
  expect(manifest.dependencies['camoufox-js']).toBeDefined();
  expect(manifest.dependencies['goliath-js']).toBeUndefined();
  const cli = resolve(root, manifest.bin.goliath);
  expect(existsSync(cli)).toBe(true);
  expect(statSync(cli).mode & 0o111).not.toBe(0);
});

// The postinstall hook runs before the rest of the tree is guaranteed to exist
// (notably during `docker build`, where each COPY is a separate layer). If a
// module it imports is not shipped, `npm install` fails with a module
// resolution error instead of downloading the browser runtime.
test('everything the postinstall hook imports is packaged', () => {
  const source = readFileSync(resolve(root, 'scripts/postinstall.js'), 'utf8');
  const imported = [...source.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => m[1]);
  expect(imported.length).toBeGreaterThan(0);

  for (const specifier of imported) {
    const target = resolve(root, 'scripts', specifier);
    expect(existsSync(target)).toBe(true);

    const relative = target.slice(root.length + 1);
    const shipped = manifest.files.some((entry) => (
      entry.endsWith('/') ? relative.startsWith(entry) : relative === entry
    ));
    expect({ specifier, shipped }).toEqual({ specifier, shipped: true });
  }
});

test('all relative static imports resolve to packaged source files', () => {
  const missing = [];
  for (const file of sourceFiles(root)) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/(?:from\s+|import\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const lineStart = source.lastIndexOf('\n', match.index) + 1;
      if (source.slice(lineStart, match.index).includes('*')) continue;
      const target = resolve(dirname(file), match[1]);
      const candidates = [target, `${target}.js`, `${target}.ts`, resolve(target, 'index.js')];
      if (!candidates.some(existsSync)) missing.push(`${file}: ${match[1]}`);
    }
  }
  expect(missing).toEqual([]);
});

test('generated API and documentation assets are present', () => {
  expect(existsSync(resolve(root, 'openapi.json'))).toBe(true);
  expect(existsSync(resolve(root, 'docs/api.html'))).toBe(true);
  expect(existsSync(resolve(root, 'assets/goliath-logo.jpg'))).toBe(true);
});
