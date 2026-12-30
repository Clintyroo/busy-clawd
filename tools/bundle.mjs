// Packs the animation files in animations/ into hooks/ours.ts, which is how they come with this copy of him: as part of his
// own code, so the limits for files that somebody made themselves (100 files, 60,000 characters) are not theirs.
//   node --no-warnings tools/bundle.mjs            writes hooks/ours.ts
//   node --no-warnings tools/bundle.mjs --check    writes nothing, and fails if hooks/ours.ts is not what it would write
// Each file is checked exactly as his own checker checks one in ~/.claude/busy-clawd/animations. A file that is wrong stops it.
// A file goes with the working word that is its name (sock-hopping.json: Sock-hopping), by tools/spinner-words.json.
// The wardrobe shows each at one moment that stands still. He picks that moment by how much there is beside him, and in some he
// is then hidden behind it. For those another moment is written: the one with most to see at which he is to be seen himself.
// Beside each file's text goes what his lists need of it at once: its name, when it is for, how long it is and that moment. He
// works those out here, the way he does for a file somebody made, so that as he loads he has nothing to read or work out. A
// file's text is only read, and its steps worked out, when he first does it.
import { registerHooks } from 'node:module'
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && !/\.\w+$/.test(spec)) {
      for (const end of ['.ts', '.tsx']) {
        const url = new URL(spec + end, ctx.parentURL)
        if (existsSync(fileURLToPath(url))) return next(url.href, ctx)
      }
    }
    return next(spec, ctx)
  },
  // He is asked about each file without the ones that were packed before: what this writes never depends on what it wrote last time.
  load(url, ctx, next) {
    return url.endsWith('/hooks/ours.ts') ? { format: 'module', shortCircuit: true, source: 'export const OURS = {}\nexport const WORDS = []\n' } : next(url, ctx)
  },
})
const root = fileURLToPath(new URL('..', import.meta.url))
const load = name => import(pathToFileURL(`${root}hooks/${name}.ts`).href)
const { actFrom } = await load('format')
const [{ teach, KIND_OF }, { IDLES }, { frame }, { CLAY }] = [await load('puppet'), await load('idles'), await load('scenes'), await load('pixels')]
/** What is seen of him and of all else at a moment, in the room an animation has, counted in half pixels. */
const [WIDE, HIGH] = [76, 48]
const seenAt = (which, t) => {
  const dots = Array(WIDE * HIGH * 4).fill('')
  for (const [x, y, w, h, color] of frame('idle', 0, 0, undefined, undefined, 0, { which, t })) {
    for (let j = Math.max(0, y * 2); j < Math.min(HIGH, y + h) * 2; j++) dots.fill(color, j * WIDE * 2 + Math.max(0, x * 2), j * WIDE * 2 + Math.min(WIDE, x + w) * 2)
  }
  const him = dots.filter(color => color === CLAY).length
  return { him, rest: dots.filter(color => color !== '').length - him }
}
/** The moment for one that hides him at the moment he would pick, or nothing if he is seen then. It is the last one he waits with just now. */
const movedFor = (lasts, still) => {
  const which = IDLES.length - 1
  const whole = seenAt(which, 0).him
  return seenAt(which, still).him >= whole / 2 ? undefined : Array.from({ length: lasts * 2 }, (_, i) => i / 2).map(t => ({ t, ...seenAt(which, t) })).filter(({ him }) => him >= whole * 0.6).reduce((best, one) => (one.rest > best.rest ? one : best), { t: 0, rest: -1 }).t
}
/** How long one is and the moment the wardrobe shows of it, as he works them out for a file that somebody made, and the other moment if that one hides him. */
const sizeOf = act => {
  teach({ 'own:still': act })
  const { lasts, still } = KIND_OF[act.when].turns.at(-1)
  const moved = act.when === 'waiting' ? movedFor(lasts, still) : undefined
  teach({})
  return { lasts, still: moved ?? still, moved }
}
/** A word as a file is named for it: small letters without their accents, and a - for whatever else is between them. */
const fileOf = word => word.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const words = new Map(JSON.parse(readFileSync(`${root}tools/spinner-words.json`, 'utf8')).map(word => [fileOf(word), word]))
const names = readdirSync(`${root}animations`).filter(name => name.endsWith('.json')).map(name => name.slice(0, -5)).sort()
const wrong = []
const rows = []
const moved = []
for (const name of names) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) { wrong.push(`${name}: a file here is named in small letters, digits and -`); continue }
  const found = actFrom(readFileSync(`${root}animations/${name}.json`, 'utf8'))
  if ('wrong' in found) { wrong.push(`${name}: ${found.wrong}`); continue }
  const [word, { lasts, still, moved: other }] = [words.get(name), sizeOf(found.is)]
  if (other !== undefined) moved.push(`${name} at ${other}`)
  const { name: title, when, words: goesWith = [] } = found.is
  // Each as a text, which Claude Code takes in much faster than as much written out as code, and which nothing reads as the code loads.
  const text = JSON.stringify(found.is).replace(/\\/g, '\\\\').replace(/'/g, "\\'")
  rows.push(`  ${JSON.stringify(name)}: { ${word === undefined ? '' : `word: ${JSON.stringify(word)}, `}name: ${JSON.stringify(title)}, when: ${JSON.stringify(when)}, lasts: ${lasts}, still: ${still}, ${goesWith.length === 0 ? '' : `words: ${JSON.stringify(goesWith)}, `}text: '${text}' },`)
}
if (wrong.length > 0) {
  console.error(wrong.join('\n'))
  process.exit(1)
}
const text = [
  '// Made by tools/bundle.mjs from the files in animations/. Not to be changed by hand: change the file there, and run that again.',
  "import type { Act } from './format'",
  '',
  '/**',
  ' * One of them as it was packed. `word` is the working word that it goes with, if any. `name`, `when` and `words` are those of its',
  ' * file, `lasts` is how long it is in tenths of a second, and `still` the moment the wardrobe shows of it: all as he would work them',
  ' * out from the file, written here so that he need not as he loads. `text` is the file itself, read when he first does it.',
  ' */',
  "export type Packed = { word?: string; name: string; when: Act['when']; lasts: number; still: number; words?: readonly string[]; text: string }",
  '/** The animations that come with this copy of him, by the name of their file. */',
  'export const OURS: Readonly<Record<string, Packed>> = {',
  ...rows,
  '}',
  '',
  '/** The working words a terminal has, from tools/spinner-words.json. The app has none, and is given one of these. */',
  `export const WORDS: readonly string[] = ${JSON.stringify([...words.values()])}`,
  '',
].join('\r\n')
const at = `${root}hooks/ours.ts`
// Claude Code loads no file of a mod that is over 1 MiB. Before that, this has to write several files.
if (Buffer.byteLength(text) > 1_000_000) {
  console.error(`hooks/ours.ts would be ${Buffer.byteLength(text)} bytes, and a file of a mod may be 1 MiB at most`)
  process.exit(1)
}
if (process.argv.includes('--check')) {
  const isSame = existsSync(at) && readFileSync(at, 'utf8') === text
  console.log(isSame ? `hooks/ours.ts is up to date: ${rows.length} animations` : 'hooks/ours.ts is not what animations/ would make. Run: node --no-warnings tools/bundle.mjs')
  process.exit(isSame ? 0 : 1)
}
writeFileSync(at, text)
console.log(`hooks/ours.ts: ${rows.length} animations, ${names.filter(name => words.has(name)).length} with a working word, ${text.length} characters`)
console.log(`without a working word: ${names.filter(name => !words.has(name)).join(', ') || 'none'}`)
console.log(`shown at another moment than he would pick: ${moved.join(', ') || 'none'}`)
