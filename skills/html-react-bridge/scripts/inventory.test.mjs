// html-react-bridge / inventory tests — axes, presets, status carry, stale marking, determinism.
// Run: node --test skills/html-react-bridge/scripts/inventory.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generateInventory, stableStringify } from './inventory.mjs';

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'inventory-test-'));
  const design = join(root, 'design');
  const screen = join(design, 'hero');
  const components = join(root, 'src', 'components');
  mkdirSync(screen, { recursive: true });
  mkdirSync(components, { recursive: true });
  writeFileSync(
    join(screen, 'index.html'),
    `<!doctype html>
<html><head><link rel="stylesheet" href="../tokens.css"></head>
<body>
  <button data-ui="button" data-tone="primary" data-icon="left">Go</button>
  <button data-ui="button" data-tone="primary">Go</button>
  <button data-ui="button" data-tone="ghost">Cancel</button>
  <article data-ui="card"><h2>Title</h2></article>
</body></html>
`,
  );
  const tokensPath = join(design, 'tokens.css');
  writeFileSync(tokensPath, ':root{--color-primary:#ff0000;--radius:4px;}\n');
  return { root, design, components, tokensPath };
}

test('axes and presets are generated from data-* markers', () => {
  const f = fixture();
  try {
    const inv = generateInventory({ designDir: f.design, componentsDir: f.components });
    const button = inv.components.find((c) => c.name === 'button');
    assert.deepEqual(button.axes, [
      { name: 'icon', values: ['left', 'none'], default: 'none' },
      { name: 'tone', values: ['ghost', 'primary'], default: 'primary' },
    ]);
    assert.deepEqual(button.presets.map((p) => p.attrs), [
      { 'data-icon': 'left', 'data-tone': 'primary' },
      { 'data-tone': 'ghost' },
      { 'data-tone': 'primary' },
    ]);
    assert.equal(button.status, 'designed');
    assert.equal(button.reactPath, null);
    assert.equal(button.stale, false);
    const card = inv.components.find((c) => c.name === 'card');
    assert.deepEqual(card.axes, []);
    assert.deepEqual(card.presets, [{ attrs: {}, selector: '[data-ui="card"]' }]);
    assert.match(inv.tokens.sha256, /^[0-9a-f]{64}$/);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test('implemented status is carried only from a matching prior inventory', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.components, 'Button.tsx'), 'export function Button() { return null; }\n');
    const first = generateInventory({ designDir: f.design, componentsDir: f.components });
    // React file exists but parity never passed: still designed, path detected.
    const button1 = first.components.find((c) => c.name === 'button');
    assert.equal(button1.status, 'designed');
    assert.match(button1.reactPath, /Button\.tsx$/);
    // Prior inventory records a passing parity: carry implemented, not stale.
    const prior = structuredClone(first);
    Object.assign(prior.components.find((c) => c.name === 'button'), {
      status: 'implemented',
      verified: { sha256: first.tokens.sha256 },
    });
    const second = generateInventory({
      designDir: f.design,
      componentsDir: f.components,
      prior,
    });
    const button2 = second.components.find((c) => c.name === 'button');
    assert.equal(button2.status, 'implemented');
    assert.equal(button2.stale, false);
    assert.equal(button2.verified.sha256, first.tokens.sha256);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test('tokens.css change marks implemented components stale', () => {
  const f = fixture();
  try {
    const first = generateInventory({ designDir: f.design, componentsDir: f.components });
    const prior = structuredClone(first);
    Object.assign(prior.components.find((c) => c.name === 'button'), {
      status: 'implemented',
      verified: { sha256: first.tokens.sha256 },
    });
    writeFileSync(f.tokensPath, ':root{--color-primary:#00ff00;--radius:4px;}\n');
    const second = generateInventory({
      designDir: f.design,
      componentsDir: f.components,
      prior,
    });
    const button = second.components.find((c) => c.name === 'button');
    assert.equal(button.status, 'implemented');
    assert.equal(button.stale, true);
    assert.notEqual(second.tokens.sha256, first.tokens.sha256);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test('changed variant fingerprint voids prior verification', () => {
  const f = fixture();
  try {
    const first = generateInventory({ designDir: f.design, componentsDir: f.components });
    const prior = structuredClone(first);
    Object.assign(prior.components.find((c) => c.name === 'button'), {
      status: 'implemented',
      verified: { sha256: first.tokens.sha256 },
    });
    const screen = join(f.design, 'hero', 'index.html');
    const html = readHtml(screen);
    writeFileSync(screen, html.replace('data-tone="ghost"', 'data-tone="ghost" data-size="lg"'));
    const second = generateInventory({
      designDir: f.design,
      componentsDir: f.components,
      prior,
    });
    const button = second.components.find((c) => c.name === 'button');
    assert.equal(button.status, 'designed');
    assert.equal(button.verified, null);
    assert.equal(button.stale, false);
    const names = button.axes.map((a) => a.name);
    assert.deepEqual(names, ['icon', 'size', 'tone']);
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test('output is deterministic across runs', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.components, 'Button.tsx'), 'export function Button() { return null; }\n');
    const a = generateInventory({ designDir: f.design, componentsDir: f.components });
    const b = generateInventory({ designDir: f.design, componentsDir: f.components });
    assert.equal(stableStringify(a), stableStringify(b));
    assert.deepEqual(
      a.components.map((c) => c.name),
      [...a.components.map((c) => c.name)].sort(),
    );
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

test('missing tokens.css is a hard error (single token source)', () => {
  const f = fixture();
  try {
    rmSync(f.tokensPath);
    assert.throws(
      () => generateInventory({ designDir: f.design, componentsDir: f.components }),
      /tokens\.css/,
    );
  } finally {
    rmSync(f.root, { recursive: true, force: true });
  }
});

function readHtml(p) {
  return readFileSyncText(p);
}

import { readFileSync as _rf } from 'node:fs';
function readFileSyncText(p) {
  return _rf(p, 'utf8');
}
