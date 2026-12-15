# Intake — modes, tracker resolution, hypothesis adjudication

Exploration of the actual code is MANDATORY in every mode. Tracker content is a starting hypothesis to verify, never a source of truth.

## Modes

| Mode | Intake |
| --- | --- |
| (a) Description only | User text only; still explore the code |
| (b) Tracker ID(s) only | Resolve IDs (below), batch-fetch, then explore |
| (c) Tracker ID(s) + user notes | Both; notes override tracker wording on intent/scope, code wins on facts |

## ID resolution

- Accepted forms: `TEAM-123` identifiers and tracker URLs containing one. Bare numbers and project-style IDs are ambiguous → dynamic questionnaire.
- Normalize (uppercase), dedupe preserving first-seen order.
- Cap: 5 IDs per proposal. More → dynamic questionnaire: merge into one proposal or split?
- Batch-fetch each issue with the available tracker tool (e.g. a Linear MCP tool fetching title, description, state, labels, links). No comments or attachments by default.
- Done/Canceled issue: never silently filter it out — warn via dynamic questionnaire.
- Several issues merge into ONE proposal by default (parent/child or same project). Unrelated teams/projects or contradictory goals → dynamic questionnaire: one proposal or one per issue?
- Failed or inaccessible lookup → open question (blocking when it was the only source); never invent issue content.

## Hypothesis adjudication

1. Extract every factual claim from the tracker issue and the user notes as unverified hypotheses (paths, fields, components, behavior, scope).
2. Explore the affected code and verify each claim against observed code. Fill tracker gaps only from observed code facts.
3. Confirmed → usable facts in the proposal. Contradicted by code → observed code wins on the proof side; record the contradiction as a blocking question or a marked assumption (ODD `S#`), never silently resolve it in the tracker's favor. What neither tracker nor code settles → open question (dynamic questionnaire when askable).
4. User notes override tracker wording on intent and scope. Factual conflicts the code cannot settle → dynamic questionnaire, wait, record the resolution.
