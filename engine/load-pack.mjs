import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findRoot } from './lib/root.mjs';

export function loadPack(start = process.cwd()) {
  const root = findRoot(start);
  const config = JSON.parse(readFileSync(resolve(root, 'harness.config.json'), 'utf8'));
  if (!config.pack || typeof config.pack !== 'string') {
    throw new Error('harness.config.json must set "pack" to a pack directory, for example "./packs/sample".');
  }
  const packDir = resolve(root, config.pack);
  const pack = JSON.parse(readFileSync(resolve(packDir, 'pack.json'), 'utf8'));
  const scan = Array.isArray(config.scan) && config.scan.length > 0 ? config.scan : ['src'];
  return { root, config, packDir, pack, scan };
}

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}
