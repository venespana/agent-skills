#!/usr/bin/env bash
# Install the design-to-React kit into OpenCode discovery paths.
# Usage: scripts/install.sh [--target <project-root>]
#   no --target: global install under ~/.config/opencode
#   --target:    project-local install under <project>/.opencode
set -eu

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SKILLS="design-flow html-react-bridge validation-flow reactjs-best-practices"
COMMANDS="design implement"
target=""

while [ $# -gt 0 ]; do
  case "$1" in
    --target)
      target="${2:?--target requires a directory}"
      shift 2
      ;;
    -h|--help)
      sed -n '2,5p' "$0"
      exit 0
      ;;
    *)
      echo "install: unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [ -n "$target" ]; then
  skills_dir="$target/.opencode/skills"
  commands_dir="$target/.opencode/commands"
else
  skills_dir="${OPENCODE_SKILLS_DIR:-$HOME/.config/opencode/skills}"
  commands_dir="${OPENCODE_COMMANDS_DIR:-$HOME/.config/opencode/commands}"
fi

mkdir -p "$skills_dir" "$commands_dir"
for skill in $SKILLS; do
  mkdir -p "$skills_dir/$skill"
  cp -R "$ROOT/skills/$skill/." "$skills_dir/$skill/"
done
cp "$ROOT/skills/design-flow/commands/design.md" "$commands_dir/design.md"
cp "$ROOT/skills/html-react-bridge/commands/implement.md" "$commands_dir/implement.md"

echo "installed skills: $SKILLS"
echo "installed commands: $COMMANDS"
echo "skills -> $skills_dir"
echo "commands -> $commands_dir"
echo "prerequisites: design-taste-frontend and flawless-ui-ux are external and must be installed separately"
