---
name: html-react-bridge
description: "Trigger: implementing a React component from a frozen HTML design artifact, or translating a designed component into React with a visual parity gate."
license: Apache-2.0
disable-model-invocation: true
metadata:
  author: venespana
  version: "1.0"
  opencode/autoinvoke: false
---

# HTML → React Bridge

Turn one designed component into a React component without redesigning it. The
frozen HTML artifact is the visual oracle; `inventory.json` is the authority on
what exists; the parity gate decides whether the work is done.

## Activation Contract
Load when the user runs `/implement <component>` or asks to implement a
component that already has a frozen HTML artifact. Generating a design belongs
to `design-flow`, not here.

## Hard Rules
1. Load `reactjs-best-practices` and `validation-flow` by ID. If either is
   unavailable, report the exact ID and stop; do not approximate their rules.
2. Before any write, run `scripts/inventory.mjs --root <project>` and read
   `design/inventory.json`. Never decide whether a component exists from memory
   or an ad-hoc grep.
3. Lookup by kebab-case name. `implemented` → reuse the file, do not recreate
   it. `designed` → translate it. `divergent` → repair and re-verify. Absent →
   report the gap and stop; do not invent a component the design does not have.
4. Never edit the frozen HTML, `tokens.css` or `output.css`. The React app must
   import the same compiled CSS. A design correction requires a new artifact
   version from `design-flow`.
5. Copy Tailwind classes verbatim. Rewrite only `behavior`: state, handlers and
   script-driven animations. CSS-only animation transfers with the classes.
6. Variants are props of one component. Use `axes` and `variants` from the
   inventory; check applicable `rules` before generating a new combination.
   `label=hidden` requires an icon and an `aria-label`.
7. Run `scripts/parity.mjs` against the frozen HTML and a real rendered React
   harness at 375, 768 and 1440. A FAIL sets `divergent` and blocks the
   completion claim; a missing browser is reported, never treated as a pass.
8. Regenerate the inventory after the write and run it with `--check` in the
   gate. Report parity evidence by path.

## Decision Gates
| Situation | Action |
| --- | --- |
| Component is `implemented` | Reuse it; report the existing file and skip creation |
| Component is absent from inventory | Stop and report; no new component without a design |
| `tokens.stale` includes the component | Re-run parity against the current `tokens.css` first |
| Parity FAIL | Set `divergent`, report the diff paths, no completion claim |
| A new variant combination is needed | Add it as a preset, check rules, run parity for that preset |
| Frozen artifact needs a change | Hand back to `design-flow`; do not edit it here |

## Execution Steps
1. Load the two skills by ID and locate the frozen artifact from the manifest.
2. Run `inventory.mjs` and look up the requested component and its status.
3. Read the component's `variants`, `axes`, `tokens`, `behavior` and `rules`.
4. Write the React component with one API mapped from `axes`, default values
   from the inventory, and variants as props rather than separate components.
5. Render the component in a real harness that imports the app's compiled CSS;
   no grey-bar approximation and no invented content.
6. Run `parity.mjs` for every verified preset at all three widths.
7. Regenerate the inventory and run `--check`.
8. Deliver the evidence package per `validation-flow` and wait for the verdict.
   Never commit without explicit approval.

## Output Contract
Report: component path, status before and after, variants implemented, parity
results with screenshot paths, inventory path, and any unresolved question.
Checks and artifacts follow `validation-flow`'s ordered evidence report.

## References
- `references/inventory-schema.md` — field reference, variant naming and rules.
- `scripts/inventory.mjs` — the only writer of `design/inventory.json`.
- `scripts/parity.mjs` — HTML versus React parity gate.
- External: `reactjs-best-practices`, `validation-flow`, `design-flow`.
