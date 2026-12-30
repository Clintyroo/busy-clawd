#!/bin/sh
# Runs only the named test files, in a side copy of this checkout: sh tools/solo.sh ours film ...
# A name is a test file in hooks/ without its ending, or a path to a changed copy of one.
R="$(cd "$(dirname "$0")/.." && pwd)"
S="$R/.solo"
mkdir -p "$S/hooks"
rm -f "$S"/hooks/*.test.tsx
cp -r "$R/.claude-plugin" "$R/types" "$R/tsconfig.json" "$S/" 2>/dev/null
for f in "$R"/hooks/*; do case "$f" in *.test.tsx) ;; *) cp "$f" "$S/hooks/" ;; esac; done
for t in "$@"; do if [ -f "$t" ]; then cp "$t" "$S/hooks/"; else cp "$R/hooks/$t.test.tsx" "$S/hooks/"; fi; done
cd "$S" && claude plugin test . 2>&1
