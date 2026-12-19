---
name: design-flow
description: "Trigger: generating a frozen HTML design artifact for a screen, or running the design half of the HTML-first agentic flow. Orchestrates the design skills and gates, then stops."
license: Apache-2.0
disable-model-invocation: true
metadata:
  author: venespana
  version: "1.0"
  opencode/autoinvoke: false
---

# Design Flow

Own the orchestration of design generation. Do not design here: the design work
belongs to the two skills this one loads. The deliverable is a frozen artifact
set that another skill can implement against.

## Activation Contract
Load when the user runs `/design <brief>` or explicitly asks to generate a
design artifact before implementation. An implementation request belongs to
`html-react-bridge`, not to this skill.

## Hard Rules
1. Before any write, load `design-taste-frontend` and `flawless-ui-ux` with the
   skill tool. If either ID is unavailable, report the exact missing ID and
   stop; never substitute your own design judgment for a missing skill.
2. Never restate or paraphrase their rules, copy decks, palettes or house rules
   inside this skill. Follow their run in order: brief and inventory, argument,
   direction, idea, copy, build, gate, look, move, report.
3. Run the `lint.mjs` and `inspect.mjs` scripts bundled with
   `design-taste-frontend` before writing any design file. A FAIL at 1440, 768
   or 390 px stops the flow: fix and rerun until there are zero FAILs.
4. `design/tokens.css` is the only token source. Define Tailwind tokens in
   `@theme`; compile to `design/output.css` with the Tailwind CLI and load that
   file from the HTML artifact. Do not use the Play CDN in a frozen artifact:
   it is development-only and compiles in the browser.
5. Mark every component boundary in the HTML artifact with `data-ui`, and its
   variants with `data-variant`, `data-tone`, `data-icon` and `data-label`.
   Tailwind classes are output, never identity.
6. Write exactly the files named in `references/output-contract.md`, with the
   manifest recording component names, selectors, axes and gate results.
7. Stop at the manifest. Do not create React components, do not translate
   classes and do not start the implementation skill.
8. The artifact is frozen after the manifest is written. Later corrections
   require a new version of the artifact, not in-place edits to a handed-off
   one.

## Decision Gates
| Situation | Action |
| --- | --- |
| A required skill ID cannot be loaded | Report the exact ID and stop |
| `lint.mjs` or `inspect.mjs` reports FAIL | Fix the design, rerun both; no write claimed as done |
| 390 px layout needs a different composition | Build it in the artifact; never defer it to implementation |
| Brief lacks a product name or a blocking fact | Ask once; do not invent the fact |
| User asks to implement in the same request | Finish the frozen artifact, then hand off to `html-react-bridge` |

## Execution Steps
1. Load both skills by ID and read the brief. State your reading of it in one
   line; ask only when a missing fact blocks the work.
2. Follow `design-taste-frontend` for direction, idea, copy, imagery and build,
   with `flawless-ui-ux` supplying product context, states and interaction.
3. Put all design tokens in `design/tokens.css` as `@theme`, compile
   `design/output.css`, and reference it from every HTML page.
4. Mark component boundaries and variant axes with `data-*` attributes while
   building each section.
5. Run both gate scripts. Fix every FAIL, treat every WARN as wrong unless you
   can defend it in one sentence, then rerun until zero FAILs.
6. Review the screenshots the inspector saved at all three widths; a passing
   meter is not a good page. Fix the top problems and look again.
7. Write the manifest from `references/output-contract.md` and stop.

## Output Contract
Paths, manifest fields and freeze rule: `references/output-contract.md`.
Report briefly: direction dealt, idea sentence, live thing, gate results,
imagery credits and sample content to confirm.

## References
- `references/output-contract.md` — the frozen artifact set and manifest shape.
- External: `design-taste-frontend`, `flawless-ui-ux` (loaded by ID, not vendored).
