# ODD feature document — shape

After the user reviews and approves the proposal, create or reuse `odd/tasks/<feature-slug>.md` (same `<feature-slug>` as `odd/proposals/<feature-slug>.json`) before any implementation. A proposal without this document is an orphan artifact.

## Header

2-3 lines plus bullets covering: objective, branch, delivery strategy, test runner. Reference the proposal JSON and HTML paths (`odd/proposals/<feature-slug>.json`, `odd/proposals/<feature-slug>.html`).

## Specs

`## Specs` with numbered `S#` entries quoting the user's exact strings/messages/examples **verbatim** — not summarized, no invented requirements. Quote Linear issue text with its ID as the source when it carries a spec (see `references/intake.md`).

## Tasks

`## Tasks` with one line per task from the proposal's `plan` section: ID, linked `S#`, route, status, commit.

```
- **T1** (S1, S2) route/path — title — STATUS (commit)
```

## Log

`## Log` last, chronological: `L1` = the original user request verbatim; later entries appended, history never rewritten. Blocking open questions from the proposal become Log entries or `S#` assumptions explicitly marked as assumptions — never silently dropped. (Questions that could be asked interactively are asked via a dynamic questionnaire when they arise and recorded as resolved; only unaskable ones reach this step as static questions.)

## Reuse and cross-links

- If `odd/tasks/<feature-slug>.md` already exists, update it instead of recreating it: append Log entries, rewrite only affected `S#`, reopen only linked tasks. Never overwrite another feature's document.
- Cross-link back: set `meta.oddTaskDoc` in the proposal JSON to the ODD doc path (see `references/evidence-schema.md`), and re-render if the proposal changes.
- Implementation starts only after the document exists, following its `## Tasks`.
