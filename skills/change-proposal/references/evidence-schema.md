# Evidence panels — field reference

Optional top-level `evidence` object in a change-proposal JSON. Every key is optional; a panel renders only when it carries at least one observed fact (pending-only panels stay out entirely; put the gap in `questions`). `meta.taskType` (`docs|bug|schema|integration|infra|feature|refactor`) is an informational chip in the title bar.

The render script rejects unknown enum values, mismatched lengths and broken references with exit 1 and a message naming the exact path (for example `evidence.output.cases[0].cells has 1 values but evidence.output.sections has 2.`).

| Key                | Panel                                        | Shape                                                                                                                               | Allowed values / rules                                                                                                                                                                                |
| ------------------ | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `traceability`     | Requirement Traceability (S1)                | `[{ spec, text, code, test, snapshot, docs, proof: { code:[], test:[], snapshot:[], docs:[] } }]`                                   | states `covered\|partial\|missing\|na`; an absent state renders blank ("Not stated"); `proof` lists show in the cell tooltip                                                                          |
| `decisionTable`    | Decision Table — Before / After (S3)         | `{ title, inputs:[], rows:[{ inputs:[], before, after, beforeOk, afterOk }] }`                                                      | row `inputs` length = `inputs` length; `beforeOk`/`afterOk` `true` (accepted) / `false` (rejected) / absent (neutral); rows whose outcome changes are tinted                                          |
| `output`           | Output Evidence (S4)                         | `{ sections:[], cases:[{ name, cells:[] }], requests:[{ title, before, after }] }`                                                  | cells `new\|changed\|unchanged`; `cells` length = `sections` length                                                                                                                                   |
| `verification`     | Verification Run (S10)                        | `{ commit, checks:[{ name, status, detail }], redGreen:[{ task, red, green }] }`                                                    | `status` `pass\|fail\|pending\|skipped`; the panel renders only when at least one check is pass/fail or a `redGreen` entry has real red/green evidence, and the commit line renders only with a real commit                                                                                                                                                               |
| `sharedResources` | Shared Resources Across PRs (S6) | `{ files:[{ path, others:[] }], mergeOrder:[] }` | `files` lists paths also touched by other PRs (`others` = their labels); `mergeOrder` lists PR labels in merge order |
| `blastRadius`      | Blast Radius (S5)                            | `{ processes:[], products:[], cells:[{ product, process, state }] }`                                                                | `state` `tested\|untested\|na`; `product`/`process` must be listed; unlisted combinations = not affected                                                                                              |
| `bug`              | Bug Reproduction & Root Cause (S2)           | `{ workItem, chain:[{ step, text }], expected, before, after, highlight }`                                                          | `step` `symptom\|reproduced\|rootCause\|fix\|verified`; `highlight` substring is marked in the three snippets                                                                                         |
| `fieldTrace`       | Field Lifecycle Trace (S7)                   | `{ layers:[], fields:[{ name, note, cells:{ <layer>: state } }], generatedNote }`                                                   | `layers` is REQUIRED whenever `fieldTrace` is present (explicit neutral layer names; there is no default); cell keys must be layers; states `added\|removed\|modified\|missing\|na` (absent = `na`) |
| `sequence`         | Call Sequence — Before / After (S8)         | `{ participants:[], messages:[{ from, to, label, change }], note }`                                                                 | `from`/`to` must be participants (`from == to` draws a self-call); `change` `added\|removed\|modified\|none`                                                                                          |
| `environments`     | Environments & Permissions (S9)             | `{ envs:[], steps:[{ name, status:{ <env>: s }, detail:{ <env>: text } }], permissions:[{ principal, action, resource, change }] }` | `envs` default `dev, staging, prod`; status/detail keys must be envs; status `pass\|fail\|pending\|na`; permission `change` `added\|removed\|modified\|none`                                          |

## Panels per task type

| `taskType`             | Fill first                                             | Often useful                                            |
| ---------------------- | ------------------------------------------------------ | ------------------------------------------------------- |
| `bug`                  | `bug`, `verification`                                  | `fieldTrace`, `blastRadius`                             |
| `schema`               | `fieldTrace`, `blastRadius`                            | `traceability`, `verification`                          |
| `integration`          | `sequence`, `decisionTable`                            | `output`, `verification`                                |
| `infra`                | `environments`, `verification`                         | —                                                       |
| `feature` / `refactor` | `traceability`, `verification`                         | any panel backed by facts                               |

## Evidence rule

Fill a panel only from observed facts: test runs, Docker runs, pipeline logs, real diffs and git history. Leave a cell or a whole panel out rather than guess; put the gap in `questions`.

Complete examples per task type: `assets/examples/*.proposal.json`.

## Optional meta and graph fields

These fields are informational: the validator tolerates them (unknown `meta` keys pass; graph nodes and plan tasks tolerate extra keys) and the template renders them when present.

- `meta.oddTaskDoc` (string): path to the ODD feature document (`odd/tasks/<feature-slug>.md`); set when the document is created or reused — the cross-link back from the proposal (see `references/odd-doc-shape.md`).
- `meta.linearRefs` (string[]): tracker issue identifiers read during intake (e.g. Linear IDs); set only when tracker intake was used (see `references/intake.md`).
- `meta.workItem`: legacy work-item reference for non-tracker flows; leave untouched when tracker intake is used — never copy a tracker ID into it.
- `meta.taskType` (`docs|bug|schema|integration|infra|feature|refactor`): informational chip; does not change validation beyond the enum check.
- Graph edges: every edge end must be a node id.
- Graph node `files` (string[]): affected file paths, rendered as basename badges.
- Graph node `riskIds` (string[]): references `risks.items[].id`, rendered as severity chips.
- `risks.items[].id` (string, optional on risk entries): stable risk identifier referenced by graph nodes' `riskIds`.
- Plan task `ref` (string, optional): tracker id (e.g. TEAM-123), rendered as a chip.
- Plan task `url` (string, optional): absolute https tracker URL, rendered as a link only when it starts with `https://`.
