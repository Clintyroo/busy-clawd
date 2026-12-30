#!/bin/sh
# What each of his modules costs as it loads, in Claude Code's own test engine: sh tools/loadtime.sh [module] [times]
# `module` is a file in hooks/ without its ending: clawd (his drawing, the default) or register (his hooks). His drawing has one
# second to load in the app, and is left out if it takes longer, so this is the number to watch as more is packed in with him.
# Every module says when it is done, in a side copy of this checkout; one's own cost is the time since the one before it was.
# Each time is a fresh run, and a line says the whole and the largest nine: "clawd in 16 ms: costumes 7, cases 2, puppet 2, ...".
# On a calm PC in December 2026: clawd 16 ms, register 20 to 30 ms. Before the animations were read at first use: 105 to 150 ms.
R="$(cd "$(dirname "$0")/.." && pwd)"
S="$R/.solo-loadtime"
M="${1:-clawd}"
rm -rf "$S"; mkdir -p "$S/hooks"
cp -r "$R/.claude-plugin" "$R/types" "$R/tsconfig.json" "$S/" 2>/dev/null
for f in "$R"/hooks/*; do case "$f" in *.test.tsx) ;; *) cp "$f" "$S/hooks/" ;; esac; done
for f in "$S"/hooks/*.ts "$S"/hooks/*.tsx; do n=$(basename "$f"); n=${n%.*}; printf "\nimport { lap as lapOfMine } from './aaa'\nlapOfMine('%s')\n" "$n" >> "$f"; done
cat > "$S/hooks/aaa.ts" <<'EOT'
export const START = performance.now()
export const LAPS: [string, number][] = []
let last = START
export const lap = (name: string): void => {
  const now = performance.now()
  LAPS.push([name, now - last])
  last = now
}
EOT
cat > "$S/hooks/loadtime.test.tsx" <<EOT
import { LAPS, START } from './aaa'
import './$M'
import { expect } from 'claude-code/testing'
import { test } from './patient'
const TOOK = performance.now() - START
const MOST = LAPS.filter(([name]) => name !== 'patient').sort((a, b) => b[1] - a[1]).slice(0, 9).map(([name, ms]) => name + ' ' + ms.toFixed(0)).join(', ')
test('$M in ' + TOOK.toFixed(0) + ' ms: ' + MOST, () => { expect(TOOK >= 0).toBe(true) })
EOT
cd "$S" || exit 1
i=0; while [ $i -lt "${2:-3}" ]; do claude plugin test . 2>&1 | grep -E " in [0-9]+ ms: |^\(fail\)|did not load|rror" | sed 's/^(pass) //; s/ \[[0-9.]*ms\]$//'; i=$((i+1)); done
