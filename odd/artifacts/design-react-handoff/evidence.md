# Work unit evidence — design-react-handoff

## Diff
New files, no existing source modified except `README.md`:

| Path | Lines | Change |
| --- | --- | --- |
| `.opencode/commands/design.md` | 4 | added |
| `.opencode/commands/implement.md` | 4 | added |
| `skills/design-flow/SKILL.md` | 74 | added |
| `skills/design-flow/references/output-contract.md` | 67 | added |
| `skills/html-react-bridge/SKILL.md` | 62 | added |
| `skills/html-react-bridge/references/inventory-schema.md` | 54 | added |
| `skills/html-react-bridge/scripts/inventory.mjs` | 165 | added |
| `skills/html-react-bridge/scripts/parity.mjs` | 92 | added |
| `skills/html-react-bridge/scripts/inventory.test.mjs` | 95 | added |
| `skills/design-flow/commands/design.md` | 4 | added (portable command, T5) |
| `skills/html-react-bridge/commands/implement.md` | 4 | added (portable command, T5) |
| `scripts/install.sh` | 55 | added (global and `--target` install, T5) |
| `README.md` | 2 rows + install section | modified (Available Skills table and installation instructions) |
| `odd/proposals/design-react-handoff.json` / `.html` | — | added earlier, proposal phase |
| `odd/tasks/design-react-handoff.md` | — | added earlier, ODD phase |

## Checks
- `node --test skills/html-react-bridge/scripts/inventory.test.mjs` → **5 pass / 0 fail**.
- `node --test skills/change-proposal/scripts/render-proposal.test.mjs` → **36 pass / 0 fail**. The earlier baseline observed 30 pass; the difference comes from pre-existing staged/unstaged work in the worktree, not from this work unit.
- `node --check skills/html-react-bridge/scripts/parity.mjs` → **OK**.
- `bash -n scripts/install.sh` → **OK**; `bash scripts/install.sh --target <tmp>` → both commands and four skills copied into `<tmp>/.opencode` (layout listed in `checks.log`).
- Frontmatter inspection of both new `SKILL.md` files → present and consistent with repo convention.
- README grep → both skills listed.
- Raw output: `odd/artifacts/design-react-handoff/checks.log`.

Tangible artifacts:
- `odd/artifacts/design-react-handoff/architecture.md` — mermaid flow and file map of the structural result.
- `odd/artifacts/design-react-handoff/checks.log` — raw green output and structural checks.

## Risk
Tier: **B** for the workflow change (it changes how an agent designs and implements; human verdict before commit). No Tier C surface: no credentials, real external effects or destructive operations.

Known limits:
- `parity.mjs` could not be exercised end-to-end here: it requires `playwright` or `playwright-core` and a rendered React harness, neither of which is part of this repo. The script fails closed with an explicit message; this is a check not run, not a pass.
- `design-taste-frontend` and `flawless-ui-ux` remain external skills referenced by ID (assumption A1), with an availability check in `$design-flow`.
- `/design` stops at the manifest; implementation is a separate explicit command (assumption A2).

## N/A
- Screenshots of UI flows: **N/A — this work unit adds no UI in this repo**; the parity gate's screenshots require a consuming app with a frozen artifact and a React harness.
- Application logs: **N/A — no runtime application was exercised**; the scripts were run directly and their raw output is in `checks.log`.

## Evidence
All artifacts are persisted in `odd/artifacts/design-react-handoff/` and cited by path above. No commit was made. Git state was left as found: pre-existing staged and unstaged changes were not touched.
