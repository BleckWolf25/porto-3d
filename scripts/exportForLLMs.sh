#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR"
OUTPUT="${1:-$PROJECT_ROOT/src-and-scripts.md}"

if [[ "$OUTPUT" != /* ]]; then
  OUTPUT="$PROJECT_ROOT/$OUTPUT"
fi

mkdir -p "$(dirname -- "$OUTPUT")"

code_language() {
  case "$1" in
    *.css) echo css ;;
    *.js) echo javascript ;;
    *.json) echo json ;;
    *.md) echo markdown ;;
    *.sh) echo bash ;;
    *.svelte) echo svelte ;;
    *.ts) echo typescript ;;
    *.tsx) echo tsx ;;
    *.xml) echo xml ;;
    *.yaml|*.yml) echo yaml ;;
    *) echo text ;;
  esac
}

fence_length() {
  awk '
    {
      line = $0
      while (match(line, /`+/)) {
        run = substr(line, RSTART, RLENGTH)
        if (length(run) > longest) longest = length(run)
        line = substr(line, RSTART + RLENGTH)
      }
    }
    END { print longest < 3 ? 3 : longest + 1 }
  ' "$1"
}

large_landmark_printed=false

{
  printf '# Source and Scripts Export\n\n'
  printf 'Generated from `src/` and `scripts/`.\n\n'

  for directory in src scripts; do
    if [[ ! -d "$PROJECT_ROOT/$directory" ]]; then
      continue
    fi

    printf '## `%s/`\n\n' "$directory"

    while IFS= read -r -d '' file; do
      relative="${file#"$PROJECT_ROOT"/}"

      if [[ "$relative" == */landmarks/* || "$relative" == landmarks/* ]]; then
        line_count="$(awk 'END { print NR }' "$file")"
        if (( line_count > 700 )); then
          if [[ "$large_landmark_printed" == true ]]; then
            continue
          fi
          large_landmark_printed=true
        fi
      fi

      language="$(code_language "$relative")"
      fence="$(printf '%*s' "$(fence_length "$file")" '' | tr ' ' '`')"

      printf '### `%s`\n\n' "$relative"
      printf '%s%s\n' "$fence" "$language"
      cat -- "$file"
      if [[ -n "$(tail -c 1 -- "$file")" ]]; then
        printf '\n'
      fi
      printf '%s\n\n' "$fence"
    done < <(find "$PROJECT_ROOT/$directory" -type f -print0 | sort -z)
  done
} > "$OUTPUT"

printf 'Exported src/ and scripts/ to %s\n' "$OUTPUT"
