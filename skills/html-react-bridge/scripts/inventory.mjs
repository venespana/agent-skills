#!/usr/bin/env node
// html-react-bridge / inventory — generate design/inventory.json from the frozen HTML artifact.
//
//   node inventory.mjs --design <designDir> --components <componentsDir> [--out <designDir>/inventory.json]
//
// Scans design/<screen>/index.html for data-ui / data-* markers, hashes design/tokens.css and
// detects existing React component files. inventory.json is GENERATED: this script is its only
// writer; hand edits are voided on the next run. Output is deterministic: sorted names and
// stableStringify key order, so equal inputs always produce equal bytes.
//
// Status model (see references/inventory-schema.md):
//   designed   — frozen markup exists, parity never passed (React file may already exist).
//   implemented — a previous parity run passed and the record fingerprint still matches.
//   divergent  — a previous parity run failed; carried until a passing run clears it.
//   stale      — implemented but tokens.css changed since verification: re-run parity.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_EXTS = ['tsx', 'jsx', 'ts', 'js'];
const ABSENT = 'none';

export function stableStringify(value) {
  if (Array.isArray(value)) return '[' + value.map((v) => stableStringify(v)).join(',') + ']';
  if (value && typeof value === 'object') {
    const body = Object.keys(value)
      .sort()
      .map((k) => JSON.stringify(k) + ':' + stableStringify(value[k]))
      .join(',');
    return '{' + body + '}';
  }
  return JSON.stringify(value);
}

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function scanScreen(html) {
  const found = new Map(); // name -> markers: array of attr objects
  const tags = html.match(/<[a-zA-Z][^<>]*>/g) || [];
  for (const tag of tags) {
    const ui = tag.match(/\bdata-ui="([^"]+)"/);
    if (!ui) continue;
    const attrs = {};
    for (const m of tag.matchAll(/\b(data-[a-zA-Z][a-zA-Z0-9-]*)="([^"]*)"/g)) {
      const key = m[1].toLowerCase();
      if (key !== 'data-ui') attrs[key] = m[2];
    }
    if (!found.has(ui[1])) found.set(ui[1], []);
    found.get(ui[1]).push(attrs);
  }
  return found;
}

function selectorFor(name, attrs) {
  let s = `[data-ui="${name}"]`;
  for (const k of Object.keys(attrs).sort()) s += `[${k}="${attrs[k]}"]`;
  return s;
}

function buildAxes(markers) {
  const keys = new Set();
  for (const m of markers) for (const k of Object.keys(m)) keys.add(k);
  return [...keys].sort().map((key) => {
    const counts = new Map();
    for (const m of markers) {
      const v = m[key] ?? ABSENT;
      counts.set(v, (counts.get(v) || 0) + 1);
    }
    const values = [...counts.keys()].sort();
    let def = values[0];
    for (const v of values) if (counts.get(v) > counts.get(def)) def = v;
    return { name: key.replace(/^data-/, ''), values, default: def };
  });
}

function buildPresets(name, markers) {
  const seen = new Map(); // canonical attrs -> preset
  for (const m of markers) {
    const canonical = stableStringify(m);
    if (!seen.has(canonical)) {
      seen.set(canonical, { attrs: m, selector: selectorFor(name, m) });
    }
  }
  return [...seen.keys()].sort().map((k) => seen.get(k));
}

function findReactPath(name, componentsDir, exts) {
  if (!componentsDir || !existsSync(componentsDir)) return null;
  const pascal = name.replace(/(^|-)([a-z])/g, (_, s, c) => c.toUpperCase());
  const flat = exts.map((e) => `${pascal}.${e}`);
  const nested = exts.map((e) => join(pascal, `index.${e}`));
  for (const rel of [...flat, ...nested]) {
    if (existsSync(join(componentsDir, rel))) return join(componentsDir, rel);
  }
  return null;
}

function componentRecord(name, markers, componentsDir, exts, tokensSha, prior) {
  const axes = buildAxes(markers);
  const presets = buildPresets(name, markers);
  const priorRecord =
    prior?.components?.find(
      (c) =>
        c.name === name &&
        c.fingerprint === stableStringify({ axes, presets }),
    ) || null;
  const record = {
    name,
    selector: `[data-ui="${name}"]`,
    fingerprint: stableStringify({ axes, presets }),
    axes,
    presets,
    reactPath: findReactPath(name, componentsDir, exts),
    status: 'designed',
    stale: false,
    verified: null,
    parity: null,
  };
  if (priorRecord) {
    record.status = priorRecord.status;
    record.verified = priorRecord.verified || null;
    record.parity = priorRecord.parity || null;
    record.stale =
      record.status === 'implemented' &&
      (!record.verified || record.verified.sha256 !== tokensSha);
  }
  return record;
}

export function generateInventory({ designDir, componentsDir, prior, out, exts = DEFAULT_EXTS }) {
  const tokensPath = join(designDir, 'tokens.css');
  if (!existsSync(tokensPath)) {
    throw new Error(`design/tokens.css is required (single token source): not found at ${tokensPath}`);
  }
  const tokensSha = sha256(readFileSync(tokensPath));

  const markers = new Map(); // name -> markers across screens
  const entries = readdirSync(designDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  const screens = [];
  for (const entry of entries) {
    const screenHtml = entry.isDirectory()
      ? join(designDir, entry.name, 'index.html')
      : entry.name === 'index.html'
        ? join(designDir, entry.name)
        : null;
    if (!screenHtml || !existsSync(screenHtml)) continue;
    screens.push(screenHtml);
    for (const [name, found] of scanScreen(readFileSync(screenHtml, 'utf8'))) {
      if (!markers.has(name)) markers.set(name, []);
      markers.get(name).push(...found);
    }
  }
  if (markers.size === 0) {
    throw new Error(`no data-ui components found in ${designDir} (run /design first)`);
  }

  const inventory = {
    tokens: { sha256: tokensSha, path: 'design/tokens.css' },
    screens: screens.map((s) => resolve(s)),
    components: [...markers.keys()].sort().map((name) =>
      componentRecord(name, markers.get(name), componentsDir, exts, tokensSha, prior),
    ),
  };
  if (out) writeFileSync(out, stableStringify(inventory) + '\n');
  return inventory;
}

function main() {
  const args = process.argv.slice(2);
  const flag = (name, def) => {
    const i = args.indexOf('--' + name);
    if (i === -1) return def;
    const v = args[i + 1];
    args.splice(i, 2);
    return v;
  };
  const designDir = flag('design', 'design');
  const componentsDir = flag('components', 'src/components');
  const out = flag('out', join(designDir, 'inventory.json'));
  if (args.includes('-h') || args.includes('--help')) {
    console.error('usage: node inventory.mjs --design <dir> --components <dir> [--out <file>]');
    process.exit(2);
  }
  const priorPath = join(designDir, 'inventory.json');
  let prior = null;
  if (existsSync(priorPath) && priorPath !== out) {
    try {
      prior = JSON.parse(readFileSync(priorPath, 'utf8'));
    } catch {
      console.error(`warning: could not parse existing ${priorPath}; regenerating from scratch`);
    }
  }
  const inv = generateInventory({ designDir, componentsDir, prior, out });
  const by = (s) => inv.components.filter((c) => c.status === s).length;
  console.log(
    `inventory: ${inv.components.length} components (${by('designed')} designed, ` +
      `${by('implemented')} implemented, ${by('divergent')} divergent) -> ${out}`,
  );
  for (const c of inv.components) {
    if (c.stale) console.log(`  stale: ${c.name} (tokens.css changed since verification)`);
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) main();
