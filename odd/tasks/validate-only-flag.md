# Validate-only flag for `render-proposal.mjs` (pilot)

Add a `--validate-only` flag to the change-proposal renderer: reuse the existing
validator, print `ok` (or the exact validation errors), exit 0/1, write no HTML and
open no browser — so CI and pre-flight checks can validate proposal JSON cheaply.

- **Branch**: `develop` (working tree only; the lead commits after user validation — NO git writes in this task).
- **Delivery**: ask-on-risk. Single work unit; the one risk gate (flag + `--out` precedence) is recorded as a working assumption in Log L2.
- **Test runner**: `node --test skills/change-proposal/scripts/render-proposal.test.mjs` (30 existing + 6 new = 36).
- **Proposal**: `odd/proposals/validate-only-flag.json` / `odd/proposals/validate-only-flag.html` — user-approved («está perfecto»).

## Specs

- **S1** (proposal `business.acceptanceCriteria[0]`, verbatim): "With --validate-only, a valid proposal prints ok and exits 0"
- **S2** (proposal `business.acceptanceCriteria[1]`, verbatim): "With --validate-only, an invalid proposal prints the exact validation error (same message as today) and exits 1"
- **S3** (proposal `business.acceptanceCriteria[2]`, verbatim): "With --validate-only, no HTML file is written and no browser is opened, even without --no-open"
- **S4** (proposal `business.acceptanceCriteria[3]`, verbatim): "Without the flag, behavior is unchanged (existing 30 tests pass)"
- **S5** (proposal `questions.items[0].proposal`, verbatim — ASSUMPTION, pending the maintainer's explicit answer on the digest card, see Log L2): "Flag wins: validate, print, exit; --out is ignored and the precedence is documented in the usage text". Contract note (proposal `contract.notes`, verbatim): "Usage line in the script header and in parseArgs gain [--validate-only]." If the user later picks an explicit error for the combined flags, reopen only this S# and its linked tasks.

## Tasks

- **T1** (S1, S2, S3, S5) `skills/change-proposal/scripts/render-proposal.mjs` — `parseArgs` gains `--validate-only`; usage/header text documents the flag and the precedence; validate-only branch prints the concise report (`ok`, plus a note when `--out` was ignored) and exits 0 right after `validate()` — invalid input keeps the existing `fail()` path (exact error, stderr, exit 1) — before template read, render, file write and browser — DONE (commit pending, lead)
- **T2** (S1, S2, S3, S5) `skills/change-proposal/scripts/render-proposal.test.mjs` — 6 new tests, RED before GREEN: (1) flag is accepted, not rejected as unexpected (S1); (2) valid → exit 0, `ok`, no HTML (S1); (3) invalid → exit 1, exact error, no HTML (S2); (4) no `--no-open` → still no HTML, no browser (S3); (5) precedence: `--out` ignored, no file, noted in the report (S5); (6) usage text mentions the flag and that `--out` is ignored (S5) — DONE (commit pending, lead)
- **T3** (S4) full suite green (36 pass) + no-flag regression: the 6 shipped examples + the pilot rendered WITHOUT the flag, byte-identical to the pre-change baseline; forbidden-terms grep stays zero — DONE

## Delivery

Working tree on `develop`; the lead commits after user validation (standing rule).
No push.

## Log

- **L1** (2026-12-15 proposal, user-approved «está perfecto») Original request, verbatim from `odd/proposals/validate-only-flag.json` `meta.summary`: "Add a --validate-only flag that validates the proposal JSON and prints ok or the exact validation errors, exiting 0/1 with no HTML render and no browser open."
- **L2** (2026-12-19, recorded decision — ASSUMPTION) Precedence for `--validate-only` + `--out`: DEFAULT is "--validate-only wins; --out ignored and documented" (proposal Q1's own proposal text, S5). This is a working assumption: proposal Q1 is blocking (owner: Maintainer) and the user's explicit answer on the digest card is pending. If the user later picks an explicit error for the combined flags, reopen only S5 and its linked tasks (T1 note wording, T2 test 4).
- **L3** (2026-12-19) T1–T3 executed and verified GREEN. Evidence: `odd/artifacts/validate-only-flag/checks.log` (RED run: 6 fail / 30 pass before T1, all on `Unexpected argument: --validate-only` or the missing usage mention; GREEN run: 36 pass / 0 fail; observed precedence: `--validate-only` + `--out` → `ok` + ignored-note, exit 0, no file; no-flag regression: 7 renders byte-identical to baseline; forbidden-terms grep 0 hits on tracked text). Proposal cross-link per odd-doc-shape: `meta.oddTaskDoc` set and the proposal HTML re-rendered (only the embedded payload line changes).
