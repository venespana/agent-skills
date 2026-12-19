# Agent Skills

[![skills.sh](https://skills.sh/b/venespana/agent-skills)](https://skills.sh/venespana/agent-skills)

Reusable skills for AI agents.

## Installation

```bash
npx skills add venespana/agent-skills
```

### Design-to-React kit (skills plus commands)
The `/design` and `/implement` commands are bundled inside their skill folders
so the kit can be installed or copied into any OpenCode site:

```bash
# global install: ~/.config/opencode/{skills,commands}
bash scripts/install.sh

# project-local install at another site: <project>/.opencode/{skills,commands}
bash scripts/install.sh --target /path/to/project
```

`design-taste-frontend` and `flawless-ui-ux` are external prerequisites and must
be installed separately. For a manual copy, place each `skills/<id>/` directory
in a skill discovery path and each `skills/<id>/commands/*.md` in a commands
path.

## Available Skills

| Skill | What it enforces |
|-------|------------------|
| [design-flow](skills/design-flow/) | Orchestrates the frozen-HTML design flow: loads the design skills, runs the gates, freezes the artifact set |
| [depwire](skills/depwire/) | Symbol-level dependency graphs: blast-radius analysis, refactor safety, dead code, security scanning |
| [html-react-bridge](skills/html-react-bridge/) | Inventory-first React implementation from a frozen artifact, with a visual parity gate |
| [gdscript-best-practices](skills/gdscript-best-practices/) | Clean code, static typing and architecture rules for Godot 4 scripting |
| [nestjs-best-practices](skills/nestjs-best-practices/) | Layered architecture, DI and validation rules for NestJS |
| [nodejs-best-practices](skills/nodejs-best-practices/) | Clean code, async patterns and SOLID rules for Node.js servers |
| [reactjs-best-practices](skills/reactjs-best-practices/) | Component purity, hooks rules and performance for React apps |
| [design-flow](skills/design-flow/) | Gated design flow: loads taste+UX skills, runs lint/inspect gates, freezes design/&lt;screen&gt;/ with tokens.css and a manifest |
| [html-react-bridge](skills/html-react-bridge/) | Inventory-first React translation of frozen designs: generated inventory.json (axes/presets), 375/768/1440 parity gate |
| [validation-flow](skills/validation-flow/) | Risk-tiered validation, tangible evidence packages and delegation doctrine for agentic development |