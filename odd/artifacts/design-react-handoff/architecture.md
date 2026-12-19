# Design-to-React handoff — structural evidence

```mermaid
flowchart TD
    A["/design &lt;brief&gt;<br/>.opencode/commands/design.md"] --> B["$design-flow<br/>skills/design-flow/SKILL.md"]
    B --> C["load by ID: design-taste-frontend<br/>+ flawless-ui-ux"]
    C --> D["run: lint.mjs + inspect.mjs<br/>1440 / 768 / 390"]
    D -->|FAIL| C
    D -->|zero FAIL| E["frozen artifact set<br/>design/tokens.css → output.css<br/>design/&lt;screen&gt;/index.html<br/>design/&lt;screen&gt;.manifest.json"]
    E --> F["STOP — no React here"]
    F --> G["/implement &lt;component&gt;<br/>.opencode/commands/implement.md"]
    G --> H["$html-react-bridge<br/>skills/html-react-bridge/SKILL.md"]
    H --> I["inventory.mjs — generated<br/>design/inventory.json"]
    I --> J{"status?"}
    J -->|implemented| K["reuse, no duplicate"]
    J -->|designed| L["copy Tailwind classes<br/>rewrite behavior only"]
    J -->|divergent| M["repair + re-verify"]
    J -->|absent| N["stop, report gap"]
    L --> O["parity.mjs — HTML vs React<br/>375 / 768 / 1440"]
    O -->|FAIL| M
    O -->|pass| P["inventory --check + evidence package"]
```

## Boundaries
- Commands are prompt templates only: they load a skill and forward arguments.
  No rule is duplicated in a command body.
- `$design-flow` owns design generation and stops at the manifest. It never
  writes React.
- `$html-react-bridge` owns implementation and never edits the frozen artifact.
- `design/inventory.json` is generated only by `inventory.mjs`; `--check` turns
  drift into a failing gate.
- `parity.mjs` is the completion authority: without a real browser it reports
  the missing dependency and exits 1, never a false pass.

## File map (observed)
| Path | Role |
| --- | --- |
| `.opencode/commands/design.md` | thin launcher for `$design-flow` |
| `.opencode/commands/implement.md` | thin launcher for `$html-react-bridge` |
| `skills/design-flow/SKILL.md` | orchestration rules |
| `skills/design-flow/references/output-contract.md` | frozen artifact contract |
| `skills/html-react-bridge/SKILL.md` | implementation rules |
| `skills/html-react-bridge/references/inventory-schema.md` | inventory field reference |
| `skills/html-react-bridge/scripts/inventory.mjs` | deterministic generator + `--check` |
| `skills/html-react-bridge/scripts/parity.mjs` | screenshot and token parity gate |
| `skills/html-react-bridge/scripts/inventory.test.mjs` | 5 tests for generation, reuse, stale, drift, determinism |
