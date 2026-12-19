import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'render-proposal.mjs');
const example = join(here, '..', 'assets', 'example.proposal.json');
const examplesDir = join(here, '..', 'assets', 'examples');

const tempDirs = [];
function tempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'change-proposal-'));
  tempDirs.push(dir);
  return dir;
}
after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

function extractData(html) {
  const match = html.match(
    /<script type="application\/json" id="proposal-data">([\s\S]*?)<\/script>/,
  );
  assert.ok(match, 'proposal-data script block must exist');
  return JSON.parse(match[1]);
}

test('renders the example proposal next to its JSON and embeds the data', () => {
  const dir = tempDir();
  const input = join(dir, 'example.json');
  writeFileSync(input, readFileSync(example));

  const stdout = execFileSync('node', [script, input, '--no-open'], {
    encoding: 'utf8',
  });

  const out = join(dir, 'example.html');
  assert.ok(existsSync(out));
  assert.match(stdout, /example\.html/);
  const html = readFileSync(out, 'utf8');
  assert.doesNotMatch(html, /__PROPOSAL_DATA__/);
  assert.deepEqual(
    extractData(html),
    JSON.parse(readFileSync(example, 'utf8')),
  );
});

test('honours --out and neutralises </script> in user text', () => {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  const data = JSON.parse(readFileSync(example, 'utf8'));
  data.meta.summary = 'evil </script><script>alert(1)</script>';
  writeFileSync(input, JSON.stringify(data));
  const out = join(dir, 'nested', 'custom.html');

  execFileSync('node', [script, input, '--out', out, '--no-open']);

  const html = readFileSync(out, 'utf8');
  assert.equal(html.match(/<\/script>/g).length, 3); // theme bootstrap + data + main
  assert.equal(extractData(html).meta.summary, data.meta.summary);
});

test('fails with exit code 1 and lists missing viewpoints', () => {
  const dir = tempDir();
  const input = join(dir, 'bad.json');
  writeFileSync(input, JSON.stringify({ meta: { title: 'x' } }));

  const result = spawnSync('node', [script, input, '--no-open'], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /Missing required section\(s\): business, architecture, dataFlow, contract, files, risks, infra, plan, questions/,
  );
  assert.ok(!existsSync(join(dir, 'bad.html')));
});

test('fails with exit code 1 when meta.title is missing', () => {
  const dir = tempDir();
  const input = join(dir, 'bad.json');
  const data = JSON.parse(readFileSync(example, 'utf8'));
  delete data.meta.title;
  writeFileSync(input, JSON.stringify(data));

  const result = spawnSync('node', [script, input, '--no-open'], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /meta\.title is required/);
});

function runWith(mutate) {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  const data = JSON.parse(readFileSync(example, 'utf8'));
  mutate(data);
  writeFileSync(input, JSON.stringify(data));
  const result = spawnSync('node', [script, input, '--no-open'], {
    encoding: 'utf8',
  });
  return { result, out: join(dir, 'p.html') };
}

test('example proposal ships a module graph with nodes and edges', () => {
  const data = JSON.parse(readFileSync(example, 'utf8'));
  assert.ok(data.graph.nodes.length > 0);
  assert.ok(data.graph.edges.length > 0);
});

test('fails with exit code 1 when a graph edge points to an unknown node', () => {
  const { result, out } = runWith((d) => {
    d.graph.edges.push({ from: d.graph.nodes[0].id, to: 'Ghost' });
  });

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /graph\.edges\[\d+\]\.to references unknown node 'Ghost'/,
  );
  assert.ok(!existsSync(out));
});

test('fails with exit code 1 when graph node ids are duplicated', () => {
  const { result } = runWith((d) => {
    d.graph.nodes.push({ ...d.graph.nodes[0] });
  });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /graph\.nodes has duplicate id/);
});

test('renders without a graph section (graph is optional)', () => {
  const { result, out } = runWith((d) => {
    delete d.graph;
  });

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(out));
});

// ---------- Evidence panels (optional, validated when present) ----------

function fullEvidence() {
  return {
    traceability: [
      {
        spec: 'S1',
        text: 'Archive carries the end date',
        code: 'covered',
        test: 'partial',
        snapshot: 'missing',
        docs: 'na',
        proof: {
          code: ['document-section-builder.service.ts'],
          test: ['spec A'],
        },
      },
    ],
    decisionTable: {
      title: 'Routing',
      inputs: ['Pkg', 'SRC_CODE'],
      rows: [
        {
          inputs: ['Package A', '105'],
          before: '400',
          after: '201',
          beforeOk: false,
          afterOk: true,
        },
      ],
    },
    output: {
      sections: ['Header', 'Archive'],
      cases: [{ name: 'TC1', cells: ['unchanged', 'new'] }],
      requests: [{ title: 'Package A 105', before: '400 X', after: '201 Y' }],
    },
    verification: {
      commit: 'abc1234',
      checks: [{ name: 'test', status: 'pass', detail: '10/10' }],
      redGreen: [{ task: 'T1', red: '1 failing', green: '10 passing' }],
    },
    sharedResources: {
      files: [{ path: 'a.ts', others: ['PR 1'] }],
      mergeOrder: ['This PR', 'PR 1'],
    },
    blastRadius: {
      processes: ['NEW', 'CHANGE'],
      products: ['PACKAGE_A'],
      cells: [{ product: 'PACKAGE_A', process: 'NEW', state: 'tested' }],
    },
    bug: {
      workItem: '1',
      chain: [{ step: 'symptom', text: 'Element absent' }],
      expected: '<a>x</a>',
      before: '',
      after: '<a>x</a>',
      highlight: '<a>x</a>',
    },
    fieldTrace: {
      layers: ['Contract schema', 'XML'],
      fields: [{ name: 'OP_X', cells: { 'Contract schema': 'removed', XML: 'na' } }],
      generatedNote: 'keep only the hunk',
    },
    sequence: {
      participants: ['API', 'SOAP'],
      messages: [{ from: 'API', to: 'SOAP', label: 'call', change: 'added' }],
    },
    environments: {
      envs: ['dev', 'prd'],
      steps: [
        {
          name: 'S3 sync',
          status: { dev: 'pass', prd: 'fail' },
          detail: { prd: 'AccessDenied' },
        },
      ],
      permissions: [
        {
          principal: 'role',
          action: 'kms:GenerateDataKey',
          resource: 'key',
          change: 'added',
        },
      ],
    },
  };
}

function runEvidence(mutate) {
  return runWith((d) => {
    d.meta.taskType = 'feature';
    d.evidence = fullEvidence();
    mutate(d);
  });
}

function assertFails(mutate, pattern) {
  const { result, out } = runEvidence(mutate);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, pattern);
  assert.ok(!existsSync(out));
}

test('renders a proposal with every evidence panel and embeds the data', () => {
  const { result, out } = runEvidence(() => {});

  assert.equal(result.status, 0, result.stderr);
  const embedded = extractData(readFileSync(out, 'utf8'));
  assert.deepEqual(embedded.evidence, fullEvidence());
  assert.equal(embedded.meta.taskType, 'feature');
});

test('renders a proposal without evidence (evidence is optional)', () => {
  const { result, out } = runWith((d) => {
    delete d.evidence;
    delete d.meta.taskType;
  });

  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(out));
});

test('fails when meta.taskType is unknown', () => {
  assertFails(
    (d) => (d.meta.taskType = 'chore'),
    /meta\.taskType has unknown value 'chore'; expected one of: docs, bug, schema, integration, infra, feature, refactor/,
  );
});

test('fails when evidence is not an object', () => {
  assertFails((d) => (d.evidence = []), /evidence must be an object/);
});

test('fails when a traceability state is unknown', () => {
  assertFails(
    (d) => (d.evidence.traceability[0].test = 'done'),
    /evidence\.traceability\[0\]\.test has unknown value 'done'; expected one of: covered, partial, missing, na/,
  );
});


test('fails when a verification check status is unknown', () => {
  assertFails(
    (d) => (d.evidence.verification.checks[0].status = 'ok'),
    /evidence\.verification\.checks\[0\]\.status has unknown value 'ok'; expected one of: pass, fail, pending, skipped/,
  );
});

test('fails when an output cell state is unknown', () => {
  assertFails(
    (d) => (d.evidence.output.cases[0].cells[1] = 'added'),
    /evidence\.output\.cases\[0\]\.cells\[1\] has unknown value 'added'; expected one of: new, changed, unchanged/,
  );
});

test('fails when a blast radius state is unknown', () => {
  assertFails(
    (d) => (d.evidence.blastRadius.cells[0].state = 'covered'),
    /evidence\.blastRadius\.cells\[0\]\.state has unknown value 'covered'; expected one of: tested, untested, na/,
  );
});

test('fails when a bug chain step is unknown', () => {
  assertFails(
    (d) => (d.evidence.bug.chain[0].step = 'guess'),
    /evidence\.bug\.chain\[0\]\.step has unknown value 'guess'; expected one of: symptom, reproduced, rootCause, fix, verified/,
  );
});

test('fails when a field trace state is unknown', () => {
  assertFails(
    (d) => (d.evidence.fieldTrace.fields[0].cells.XML = 'gone'),
    /evidence\.fieldTrace\.fields\[0\]\.cells\.XML has unknown value 'gone'; expected one of: added, removed, modified, missing, na/,
  );
});

test('fails when a field trace cell names an unknown layer', () => {
  assertFails(
    (d) => (d.evidence.fieldTrace.fields[0].cells.Kafka = 'added'),
    /evidence\.fieldTrace\.fields\[0\]\.cells has unknown layer 'Kafka'/,
  );
});

test('fails when a field trace has no layers', () => {
assertFails(
(d) => delete d.evidence.fieldTrace.layers,
/evidence\.fieldTrace\.layers is required when evidence\.fieldTrace is present/,
);
});

test('renders environments against the default dev/staging/prod set', () => {
const { result, out } = runEvidence((d) => {
delete d.evidence.environments.envs;
d.evidence.environments.steps[0].status = { staging: 'pass', prod: 'fail' };
d.evidence.environments.steps[0].detail = { prod: 'AccessDenied' };
});
assert.equal(result.status, 0, result.stderr);
assert.ok(existsSync(out));
});

test('fails when a sequence message change is unknown', () => {
  assertFails(
    (d) => (d.evidence.sequence.messages[0].change = 'new'),
    /evidence\.sequence\.messages\[0\]\.change has unknown value 'new'; expected one of: added, removed, modified, none/,
  );
});

test('fails when a permission change is unknown', () => {
  assertFails(
    (d) => (d.evidence.environments.permissions[0].change = 'granted'),
    /evidence\.environments\.permissions\[0\]\.change has unknown value 'granted'; expected one of: added, removed, modified, none/,
  );
});

test('fails when an environment status is unknown', () => {
  assertFails(
    (d) => (d.evidence.environments.steps[0].status.dev = 'green'),
    /evidence\.environments\.steps\[0\]\.status\.dev has unknown value 'green'; expected one of: pass, fail, pending, na/,
  );
});

test('fails when a decision table row has the wrong number of inputs', () => {
  assertFails(
    (d) => d.evidence.decisionTable.rows[0].inputs.push('OFF'),
    /evidence\.decisionTable\.rows\[0\]\.inputs has 3 values but evidence\.decisionTable\.inputs has 2/,
  );
});

test('fails when an output case has the wrong number of cells', () => {
  assertFails(
    (d) => d.evidence.output.cases[0].cells.pop(),
    /evidence\.output\.cases\[0\]\.cells has 1 values but evidence\.output\.sections has 2/,
  );
});



test('fails when a sequence message references an unknown participant', () => {
  assertFails(
    (d) => (d.evidence.sequence.messages[0].to = 'Ghost'),
    /evidence\.sequence\.messages\[0\]\.to references unknown participant 'Ghost'/,
  );
});

test('fails when a blast radius cell references an unlisted product or process', () => {
  assertFails(
    (d) => (d.evidence.blastRadius.cells[0].product = 'PACKAGE_B_AVP'),
    /evidence\.blastRadius\.cells\[0\]\.product references unlisted product 'PACKAGE_B_AVP'/,
  );
  assertFails(
    (d) => (d.evidence.blastRadius.cells[0].process = 'CANCEL'),
    /evidence\.blastRadius\.cells\[0\]\.process references unlisted process 'CANCEL'/,
  );
});


test('fails when an environment step names an unknown environment', () => {
  assertFails(
    (d) => (d.evidence.environments.steps[0].status.uat = 'pass'),
    /evidence\.environments\.steps\[0\]\.status has unknown environment 'uat'; expected one of: dev, prd/,
  );
});

test('ships one example per task type and each renders with its evidence embedded', () => {
  const files = readdirSync(examplesDir).filter((f) => f.endsWith('.json'));
  const taskTypes = [];
  for (const file of files) {
    const dir = tempDir();
    const out = join(dir, file.replace(/\.json$/, '.html'));
    const source = JSON.parse(readFileSync(join(examplesDir, file), 'utf8'));
    const result = spawnSync(
      'node',
      [script, join(examplesDir, file), '--out', out, '--no-open'],
      { encoding: 'utf8' },
    );

    assert.equal(result.status, 0, `${file}: ${result.stderr}`);
    assert.deepEqual(extractData(readFileSync(out, 'utf8')), source, file);
    assert.ok(source.evidence, `${file} must carry evidence`);
    taskTypes.push(source.meta.taskType);
  }
  assert.deepEqual(taskTypes.sort(), [
    'bug',
    'docs',
    'infra',
    'integration',
    'schema',
  ]);
});

// ---------- --validate-only (validate and exit: no render, no browser) ----------

test('accepts --validate-only without rejecting it as an unexpected argument', () => {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  writeFileSync(input, readFileSync(example));

  const stdout = execFileSync(
    'node',
    [script, input, '--validate-only', '--no-open'],
    { encoding: 'utf8' },
  );

  assert.match(stdout, /\bok\b/);
});

test('with --validate-only a valid proposal exits 0, prints ok and writes no HTML', () => {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  writeFileSync(input, readFileSync(example));

  const result = spawnSync('node', [script, input, '--validate-only', '--no-open'], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\bok\b/);
  assert.ok(!existsSync(join(dir, 'p.html')));
});

test('with --validate-only an invalid proposal exits 1 with the exact validation error and writes no HTML', () => {
  const dir = tempDir();
  const input = join(dir, 'bad.json');
  writeFileSync(input, JSON.stringify({ meta: { title: 'x' } }));

  const result = spawnSync('node', [script, input, '--validate-only', '--no-open'], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /Missing required section\(s\): business, architecture, dataFlow, contract, files, risks, infra, plan, questions/,
  );
  assert.ok(!existsSync(join(dir, 'bad.html')));
});

test('with --validate-only and no --no-open still writes no HTML and opens no browser', () => {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  writeFileSync(input, readFileSync(example));

  const result = spawnSync('node', [script, input, '--validate-only'], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\bok\b/);
  assert.ok(!existsSync(join(dir, 'p.html')));
  assert.doesNotMatch(result.stderr, /could not open a browser/);
});

test('with --validate-only, --out is ignored: the report notes it and no file is written', () => {
  const dir = tempDir();
  const input = join(dir, 'p.json');
  writeFileSync(input, readFileSync(example));
  const out = join(dir, 'custom.html');

  const result = spawnSync(
    'node',
    [script, input, '--validate-only', '--out', out, '--no-open'],
    { encoding: 'utf8' },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\bok\b/);
  assert.match(result.stdout, /--out/);
  assert.match(result.stdout, /ignored/);
  assert.ok(!existsSync(out));
  assert.ok(!existsSync(join(dir, 'p.html')));
});

test('the usage text documents --validate-only and that --out is ignored', () => {
  const result = spawnSync('node', [script], { encoding: 'utf8' });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /Usage: render-proposal\.mjs <proposal\.json>/);
  assert.match(result.stderr, /--validate-only/);
  assert.match(result.stderr, /--out is ignored/);
});
