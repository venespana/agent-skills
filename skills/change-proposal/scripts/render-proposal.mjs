#!/usr/bin/env node
// Render a change-proposal JSON into a self-contained HTML page and open it.
// Usage: node render-proposal.mjs <proposal.json> [--out <file.html>] [--no-open] [--validate-only]
//   --validate-only validates the proposal and exits (no HTML written, no browser);
//   it wins over --out, which is ignored.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const REQUIRED_SECTIONS = [
  'business',
  'architecture',
  'dataFlow',
  'contract',
  'files',
  'risks',
  'infra',
  'plan',
  'questions',
];
const PLACEHOLDER = '__PROPOSAL_DATA__';

function fail(message) {
  process.stderr.write(`render-proposal: ${message}\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = {
    input: undefined,
    out: undefined,
    open: true,
    validateOnly: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--no-open') args.open = false;
    else if (arg === '--out') args.out = argv[++i];
    else if (arg === '--validate-only') args.validateOnly = true;
    else if (!args.input) args.input = arg;
    else fail(`Unexpected argument: ${arg}`);
  }
  if (!args.input) {
    fail(
      'Usage: render-proposal.mjs <proposal.json> [--out <file.html>] [--no-open] [--validate-only]\n' +
        '  --validate-only validates and exits (no HTML written, no browser); --out is ignored when both are given.',
    );
  }
  return args;
}

function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail('The proposal must be a JSON object.');
  }
  const missing = REQUIRED_SECTIONS.filter((key) => !(key in data));
  if (missing.length) {
    fail(
      `Missing required section(s): ${missing.join(', ')}. ` +
        'Every viewpoint must be present; use empty arrays plus "notes" when a view has no impact.',
    );
  }
  if (
    !data.meta ||
    typeof data.meta.title !== 'string' ||
    !data.meta.title.trim()
  ) {
    fail('meta.title is required.');
  }
  if (data.meta.taskType !== undefined) {
    oneOf(data.meta.taskType, TASK_TYPES, 'meta.taskType');
  }
  if (data.graph !== undefined) validateGraph(data.graph);
  if (data.evidence !== undefined) validateEvidence(data.evidence, data);
}

const TASK_TYPES = [
  'docs',
  'bug',
  'schema',
  'integration',
  'infra',
  'feature',
  'refactor',
];
const TRACE_STATES = ['covered', 'partial', 'missing', 'na'];
const TRACE_COLUMNS = ['code', 'test', 'snapshot', 'docs'];
const OUTPUT_STATES = ['new', 'changed', 'unchanged'];
const CHECK_STATUSES = ['pass', 'fail', 'pending', 'skipped'];
const BLAST_STATES = ['tested', 'untested', 'na'];
const BUG_STEPS = ['symptom', 'reproduced', 'rootCause', 'fix', 'verified'];
const FIELD_STATES = ['added', 'removed', 'modified', 'missing', 'na'];
const CHANGES = ['added', 'removed', 'modified', 'none'];
const ENV_STATUSES = ['pass', 'fail', 'pending', 'na'];
const DEFAULT_ENVS = ['dev', 'staging', 'prod'];
const OBJECT_PANELS = [
  'decisionTable',
  'output',
  'verification',
  'sharedResources',
  'blastRadius',
  'bug',
  'fieldTrace',
  'sequence',
  'environments',
];

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function oneOf(value, allowed, path) {
  if (!allowed.includes(value)) {
    fail(
      `${path} has unknown value '${value}'; expected one of: ${allowed.join(', ')}.`,
    );
  }
}

// Optional value: absent is fine, present must be in the allowed set.
function optionalOneOf(value, allowed, path) {
  if (value !== undefined) oneOf(value, allowed, path);
}

function list(value, path) {
  if (value === undefined) return [];
  if (!Array.isArray(value)) fail(`${path} must be an array.`);
  return value;
}

function sameLength(values, path, header, headerPath) {
  const items = list(values, path);
  if (items.length !== header.length) {
    fail(
      `${path} has ${items.length} values but ${headerPath} has ${header.length}.`,
    );
  }
  return items;
}

function validateEvidence(evidence, data) {
  if (!isObject(evidence)) fail('evidence must be an object.');
  const e = 'evidence';
  OBJECT_PANELS.forEach((key) => {
    if (evidence[key] !== undefined && !isObject(evidence[key])) {
      fail(`${e}.${key} must be an object.`);
    }
  });

  list(evidence.traceability, `${e}.traceability`).forEach((row, i) => {
    TRACE_COLUMNS.forEach((col) =>
      optionalOneOf(row?.[col], TRACE_STATES, `${e}.traceability[${i}].${col}`),
    );
  });

  if (evidence.decisionTable !== undefined) {
    const p = `${e}.decisionTable`;
    const inputs = list(evidence.decisionTable.inputs, `${p}.inputs`);
    list(evidence.decisionTable.rows, `${p}.rows`).forEach((row, r) =>
      sameLength(row?.inputs, `${p}.rows[${r}].inputs`, inputs, `${p}.inputs`),
    );
  }

  if (evidence.output !== undefined) {
    const p = `${e}.output`;
    const sections = list(evidence.output.sections, `${p}.sections`);
    list(evidence.output.cases, `${p}.cases`).forEach((item, r) => {
      const cp = `${p}.cases[${r}].cells`;
      sameLength(item?.cells, cp, sections, `${p}.sections`).forEach(
        (cell, c) => oneOf(cell, OUTPUT_STATES, `${cp}[${c}]`),
      );
    });
    list(evidence.output.requests, `${p}.requests`);
  }

  if (evidence.verification !== undefined) {
    const p = `${e}.verification`;
    list(evidence.verification.checks, `${p}.checks`).forEach((check, i) =>
      oneOf(check?.status, CHECK_STATUSES, `${p}.checks[${i}].status`),
    );
    list(evidence.verification.redGreen, `${p}.redGreen`);
  }

  if (evidence.sharedResources !== undefined) {
  const p = `${e}.sharedResources`;
  list(evidence.sharedResources.files, `${p}.files`);
  list(evidence.sharedResources.mergeOrder, `${p}.mergeOrder`);
  }

  if (evidence.blastRadius !== undefined) {
    const p = `${e}.blastRadius`;
    const processes = list(evidence.blastRadius.processes, `${p}.processes`);
    const products = list(evidence.blastRadius.products, `${p}.products`);
    list(evidence.blastRadius.cells, `${p}.cells`).forEach((cell, i) => {
      const cp = `${p}.cells[${i}]`;
      if (!products.includes(cell?.product)) {
        fail(`${cp}.product references unlisted product '${cell?.product}'.`);
      }
      if (!processes.includes(cell?.process)) {
        fail(`${cp}.process references unlisted process '${cell?.process}'.`);
      }
      oneOf(cell.state, BLAST_STATES, `${cp}.state`);
    });
  }

  if (evidence.bug !== undefined) {
    list(evidence.bug.chain, `${e}.bug.chain`).forEach((link, i) =>
      oneOf(link?.step, BUG_STEPS, `${e}.bug.chain[${i}].step`),
    );
  }

  if (evidence.fieldTrace !== undefined) {
    const p = `${e}.fieldTrace`;
    if (evidence.fieldTrace.layers === undefined) {
    fail(`${p}.layers is required when evidence.fieldTrace is present.`);
    }
    const layers = list(evidence.fieldTrace.layers, `${p}.layers`);
    list(evidence.fieldTrace.fields, `${p}.fields`).forEach((field, i) => {
      const cp = `${p}.fields[${i}].cells`;
      const cells = field?.cells ?? {};
      if (!isObject(cells)) fail(`${cp} must be an object.`);
      Object.keys(cells).forEach((layer) => {
        if (!layers.includes(layer)) {
          fail(
            `${cp} has unknown layer '${layer}'; expected one of: ${layers.join(', ')}.`,
          );
        }
        oneOf(cells[layer], FIELD_STATES, `${cp}.${layer}`);
      });
    });
  }

  if (evidence.sequence !== undefined) {
    const p = `${e}.sequence`;
    const participants = list(
      evidence.sequence.participants,
      `${p}.participants`,
    );
    list(evidence.sequence.messages, `${p}.messages`).forEach((msg, i) => {
      ['from', 'to'].forEach((end) => {
        if (!participants.includes(msg?.[end])) {
          fail(
            `${p}.messages[${i}].${end} references unknown participant '${msg?.[end]}'.`,
          );
        }
      });
      optionalOneOf(msg.change, CHANGES, `${p}.messages[${i}].change`);
    });
  }

  if (evidence.environments !== undefined) {
    const p = `${e}.environments`;
    const envs =
      evidence.environments.envs === undefined
        ? DEFAULT_ENVS
        : list(evidence.environments.envs, `${p}.envs`);
    list(evidence.environments.steps, `${p}.steps`).forEach((step, i) => {
      ['status', 'detail'].forEach((key) => {
        const map = step?.[key] ?? {};
        const sp = `${p}.steps[${i}].${key}`;
        if (!isObject(map)) fail(`${sp} must be an object.`);
        Object.keys(map).forEach((env) => {
          if (!envs.includes(env)) {
            fail(
              `${sp} has unknown environment '${env}'; expected one of: ${envs.join(', ')}.`,
            );
          }
          if (key === 'status') oneOf(map[env], ENV_STATUSES, `${sp}.${env}`);
        });
      });
    });
    list(evidence.environments.permissions, `${p}.permissions`).forEach(
      (perm, i) =>
        optionalOneOf(perm?.change, CHANGES, `${p}.permissions[${i}].change`),
    );
  }
}

function validateGraph(graph) {
  if (!graph || !Array.isArray(graph.nodes))
    fail('graph.nodes must be an array.');
  const edges = graph.edges === undefined ? [] : graph.edges;
  if (!Array.isArray(edges)) fail('graph.edges must be an array.');
  const ids = new Set();
  graph.nodes.forEach((node, i) => {
    if (!node || typeof node.id !== 'string' || !node.id) {
      fail(`graph.nodes[${i}].id is required.`);
    }
    if (ids.has(node.id)) fail(`graph.nodes has duplicate id '${node.id}'.`);
    ids.add(node.id);
  });
  edges.forEach((edge, i) => {
    ['from', 'to'].forEach((end) => {
      if (!ids.has(edge?.[end])) {
        fail(
          `graph.edges[${i}].${end} references unknown node '${edge?.[end]}'.`,
        );
      }
    });
  });
}

function openInBrowser(file) {
  const platformCommands = {
    darwin: ['open', [file]],
    win32: ['cmd', ['/c', 'start', '', file]],
  };
  const [command, commandArgs] = platformCommands[process.platform] ?? [
    'xdg-open',
    [file],
  ];
  const child = spawn(command, commandArgs, {
    detached: true,
    stdio: 'ignore',
  });
  child.on('error', () =>
    process.stderr.write(
      `render-proposal: could not open a browser; open ${file} manually.\n`,
    ),
  );
  child.unref();
}

const args = parseArgs(process.argv.slice(2));
const inputPath = resolve(args.input);

let data;
try {
  data = JSON.parse(readFileSync(inputPath, 'utf8'));
} catch (error) {
  fail(`Cannot read ${inputPath}: ${error.message}`);
}
validate(data);

if (args.validateOnly) {
  process.stdout.write('ok\n');
  if (args.out) {
    process.stdout.write(
      `note: --out '${args.out}' ignored (--validate-only wins; no file written)\n`,
    );
  }
} else {
  const templatePath = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'assets',
    'template.html',
  );
  const template = readFileSync(templatePath, 'utf8');
  if (!template.includes(PLACEHOLDER))
    fail(`Template has no ${PLACEHOLDER} placeholder.`);

  // Escape "<" so user text can never close the <script> block that holds the data.
  const payload = JSON.stringify(data).replace(/</g, '\\u003c');
  const html = template.split(PLACEHOLDER).join(payload);

  const outPath = resolve(
    args.out ??
      join(dirname(inputPath), `${basename(inputPath, extname(inputPath))}.html`),
  );
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html, 'utf8');
  process.stdout.write(`Change proposal written to ${outPath}\n`);

  if (args.open) openInBrowser(outPath);
}
