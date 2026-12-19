---
name: change-proposal
description: "Trigger: change proposal, proposal html, visualize a change, before implementing task X. Build a visual multi-viewpoint HTML change proposal; mandatory pre-implementation gate — no code changes without an approved proposal and its ODD document."
license: MIT
metadata:
  author: OrquestAI
  version: 1.0.0
---
## Activation Contract
MANDATORY: load this skill for EVERY task, work item, or feature — before any implementation — regardless of how the task arrives (user description, tracker ID(s), or both). The chain proposal → user review → ODD feature document gates ALL code changes; implementing a change without an approved proposal and its ODD document is a workflow violation. Carve-out: answering questions or read-only explanations with no code change do not require a proposal.

## Hard Rules
- Read-only; fill EVERY viewpoint (`business`, `architecture`, `dataFlow`, `contract`, `files`, `risks`, `infra`, `plan`, `questions`) — no-impact = empty arrays + `notes`, never omit.
- All paths/fields/codes from actual code; guesses → questions, never invented.
- Fill `graph` (touched + unchanged neighbours; edges only real imports/DI). Optionals: `references/evidence-schema.md`.
- Enums/scales: `change`/`impact` ∈ added|modified|removed|none; risk 1–3; `effort` numeric in `plan.unit`.
- No implementation until `odd/tasks/<feature-slug>.md` exists (same slug); then set `meta.oddTaskDoc`.
- Tracker = hypothesis, not truth: verify claims in code EVERY mode; unconfirmed → out/questions; code wins proof, contradictions recorded. → `references/intake.md`.
- Doubts → dynamic questionnaire (options + note); wait; record resolution (`questions.items`/ODD Log). Unaskable → static question.
- Evidence only observed facts; gaps → `questions`; panels render only with ≥1 fact.
- Write `odd/proposals/<feature-slug>.{json,html}` (committed), English; never edit template per proposal.

## Decision Gates
| Situation | Action |
| --- | --- |
| Tracker ID(s) given | Resolve per `references/intake.md`; failed lookup → open question |
| Ambiguity (ID, unrelated, Done/Canceled, >5, scope, conflicts) | Questionnaire; wait; record |
| Touches assembly/mapping/contract | Load domain skill(s) if available |
| Needs >5 lookups | Delegate one read-only explorer |

Panels/type: `references/evidence-schema.md`.

## Execution Steps
1. Intake + exploration (`references/intake.md`):

| Mode | Intake |
| --- | --- |
| Description only | Text; still explore |
| ID(s) only | Normalize/dedupe/cap 5, fetch, explore |
| ID(s) + notes | Both; notes=intent, code=facts |

2. Copy `assets/example.proposal.json` (or per-type match) to `odd/proposals/<feature-slug>.json`; fill sections, `graph`, evidence.
3. Run `node <skill-dir>/scripts/render-proposal.mjs odd/proposals/<feature-slug>.json --no-open`. Display, in order: (1) file panel if the runtime offers one (e.g., OpenChamber `file.open` on the absolute HTML path) — preferred: full width, no local server; (2) inline if offered (serve `odd/` over HTTP, iframe); (3) else browser (re-run w/o `--no-open`); (4) CI: file only.
4. Exit 1 → fix reported section/field/reference; rerun.
5. Ask user to review first.
6. After approval: create/reuse `odd/tasks/<feature-slug>.md` per `references/odd-doc-shape.md`; set `meta.oddTaskDoc`.
7. Then implement per its `## Tasks`.

## Output Contract
- HTML/JSON paths; viewpoints one line each (yes/no)
- Panels filled; static blockers remaining
- After review: ODD path, `S#`/`T#` counts, carried blockers
- Tracker IDs read/failed + questionnaire resolutions
- Display path used (file panel/inline/browser/`--no-open`)

## References
- `<skill-dir>` is the directory containing this SKILL.md.
- `assets/template.html`
- `assets/example.proposal.json`, `assets/examples/`
- `references/evidence-schema.md`
- `references/intake.md`
- `references/odd-doc-shape.md`
- `scripts/render-proposal.mjs` — tests: `node --test <skill-dir>/scripts/render-proposal.test.mjs`
