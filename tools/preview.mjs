// Checks animation files with the mod's own checker and draws each one, without the app.
//   node tools/preview.mjs <folder with .json files> <folder for pictures> [name ...]
// For each file it prints what the checker says, and writes <name>.png (twelve moments, as the mod draws it),
// <name>-strip.png (a frame every 0.3 seconds, on dark), <name>-light.png (every 0.6 seconds, on light) and
// <name>.svg (it playing, on a loop).
import { registerHooks } from 'node:module'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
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
})
const { strip } = await import(new URL('../tools/strip.mjs', import.meta.url).href)
const hooks = fileURLToPath(new URL('../hooks', import.meta.url))
const [from, out, ...only] = process.argv.slice(2)
if (!from || !out) { console.log('usage: node tools/preview.mjs <animations folder> <pictures folder> [name ...]'); process.exit(2) }
mkdirSync(out, { recursive: true })
const load = name => import(pathToFileURL(`${hooks}/${name}.ts`).href)
const { actFrom, hintsForAct, ownId, LASTS, HOME } = await load('format')
const { piecesIn } = await load('costumes')
const { teach, KIND_OF } = await load('puppet')
const { sheetOfAct } = await load('proof')
const { filmOf } = await load('film')
const { frame } = await load('scenes')
const names = readdirSync(from).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).filter(n => only.length === 0 || only.includes(n))
const acts = {}
let bad = 0
for (const name of names) {
  const found = actFrom(readFileSync(`${from}/${name}.json`, 'utf8'))
  if ('wrong' in found) { bad++; console.log(`${name}: WRONG  ${found.wrong}`) } else acts[ownId(`${name}.json`)] = found.is
}
teach(acts)
for (const [id, act] of Object.entries(acts)) {
  const name = id.slice(4)
  const { turns } = KIND_OF[act.when]
  const which = turns.findIndex(turn => turn.id === id)
  const lasts = turns[which].lasts
  const at = t =>
    act.when === 'waiting' ? frame('idle', 0, 0, undefined, undefined, 0, { which, t })
    : act.when === 'thinking' ? frame('ponder', t, 0, undefined, undefined, 0, undefined, false, { silly: { which, t, into: 1 } })
    : frame('done', t, 0, undefined, undefined, 0, undefined, false, { cheer: which })
  writeFileSync(`${out}/${name}.png`, Buffer.from(sheetOfAct(act.when, which), 'base64'))
  const moments = Array.from({ length: Math.ceil(lasts) + 1 }, (_, i) => i)
  writeFileSync(`${out}/${name}.svg`, filmOf(at, { moments, rests: 12, still: lasts / 2 }, [0, 0, 80, 48]).always)
  strip(`${out}/${name}-strip.png`, at, Array.from({ length: Math.ceil(lasts / 3) }, (_, i) => i * 3 + 1.5))
  // The same on a light message box, every 0.6 seconds, for whoever uses the light theme.
  strip(`${out}/${name}-light.png`, at, Array.from({ length: Math.ceil(lasts / 6) }, (_, i) => i * 6 + 3), { back: ['#faf9f5', '#f0eee6'] })
  const pieces = Object.values(act.things).reduce((n, { picture }) => n + piecesIn(picture).length, 0)
  const steps = act.steps.reduce((n, { takes }) => n + takes, 0)
  console.log(`${name}: ok  "${act.name}"  when ${act.when}, steps ${steps} of ${LASTS[act.when] - HOME[act.when]}, plays ${(lasts / 10).toFixed(1)}s, ${Object.keys(act.things).length} things, ${pieces} of 150 pieces${act.words ? ', words ' + act.words.join(' ') : ''}`)
  for (const hint of hintsForAct(act)) console.log('   hint:', hint)
}
process.exitCode = bad ? 1 : 0
