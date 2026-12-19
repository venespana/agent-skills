#!/usr/bin/env node
// Compare a frozen HTML artifact with a rendered React harness at fixed widths.
// Usage: node parity.mjs --html <file> --harness <file> [--out <dir>] [--widths 375,768,1440] [--tokens <csv>]
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

function parseArgs(argv) {
  const args = { html: undefined, harness: undefined, out: 'parity', widths: [375, 768, 1440], tokens: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--html') args.html = argv[++i];
    else if (argv[i] === '--harness') args.harness = argv[++i];
    else if (argv[i] === '--out') args.out = argv[++i];
    else if (argv[i] === '--widths') args.widths = argv[++i].split(',').map(Number);
    else if (argv[i] === '--tokens') args.tokens = argv[++i].split(',').filter(Boolean);
    else throw new Error(`Unexpected argument: ${argv[i]}`);
  }
  for (const key of ['html', 'harness']) if (!args[key]) throw new Error(`--${key} is required`);
  return args;
}

async function chromium() {
  for (const id of ['playwright', 'playwright-core']) {
    try {
      return (await import(id)).chromium;
    } catch (error) {
      if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    }
  }
  throw new Error('parity: install playwright or playwright-core before running this gate');
}

const sha = (buffer) => createHash('sha256').update(buffer).digest('hex');

async function capture(browser, file, width, out, label, tokens) {
  const page = await browser.newPage();
  await page.setViewportSize({ width, height: 900 });
  await page.goto(pathToFileURL(file).href);
  const shot = join(out, `${width}-${label}.png`);
  await page.screenshot({ path: shot, fullPage: true });
  const values = {};
  for (const token of tokens) {
    values[token] = await page.evaluate(
      (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
      token
    );
  }
  await page.close();
  return { shot, sha: sha(readFileSync(shot)), tokens: values };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  mkdirSync(args.out, { recursive: true });
  const browser = await (await chromium()).launch({
    executablePath: process.env.CHROME_PATH || undefined,
  });
  const results = [];
  try {
    for (const width of args.widths) {
      if (!Number.isInteger(width) || width <= 0) throw new Error(`Invalid width: ${width}`);
      const html = await capture(browser, args.html, width, args.out, 'html', args.tokens);
      const harness = await capture(browser, args.harness, width, args.out, 'harness', args.tokens);
      const tokenMismatch = args.tokens.filter((t) => html.tokens[t] !== harness.tokens[t]);
      results.push({
        width,
        html: { path: html.shot, sha256: html.sha },
        harness: { path: harness.shot, sha256: harness.sha },
        screenshotMatch: html.sha === harness.sha,
        tokenMismatch,
      });
    }
  } finally {
    await browser.close();
  }
  const pass = results.every((r) => r.screenshotMatch && r.tokenMismatch.length === 0);
  const report = { pass, widths: args.widths, results };
  writeFileSync(join(args.out, 'parity.json'), `${JSON.stringify(report, null, 2)}\n`);
  process.stdout.write(`parity: ${pass ? 'pass' : 'FAIL'} (${results.length} widths, ${join(args.out, 'parity.json')})\n`);
  if (!pass) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(`parity: ${error.message}\n`);
  process.exit(1);
});
