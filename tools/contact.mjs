// One picture of many animations, for checking a batch at a glance: a row for each, six moments on dark, then the same six on light.
//   node tools/contact.mjs <folder with .json files> <picture to write .png> <name> [<name> ...]
import { registerHooks } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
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
const { strip } = await import(new URL('./strip.mjs', import.meta.url).href)
const hooks = fileURLToPath(new URL('../hooks', import.meta.url))
const [from, out, ...names] = process.argv.slice(2)
const load = name => import(pathToFileURL(`${hooks}/${name}.ts`).href)
const { actFrom, ownId } = await load('format')
const { teach, KIND_OF } = await load('puppet')
const { frame } = await load('scenes')
const acts = {}
for (const name of names) {
  const found = actFrom(readFileSync(`${from}/${name}.json`, 'utf8'))
  if ('wrong' in found) console.log(`${name}: WRONG  ${found.wrong}`)
  else acts[ownId(`${name}.json`)] = found.is
}
teach(acts)
const EACH = 6
const moments = []
const rows = []
for (const name of names) {
  const id = ownId(`${name}.json`)
  const act = acts[id]
  if (act === undefined) continue
  const { turns } = KIND_OF[act.when]
  const which = turns.findIndex(turn => turn.id === id)
  const lasts = turns[which].lasts
  // Not the very start or the way home: the six moments spread over what happens in between.
  const times = Array.from({ length: EACH }, (_, i) => (lasts - 8) * (i + 0.6) / EACH)
  for (let half = 0; half < 2; half++) for (const t of times) moments.push({ which, t, when: act.when })
  rows.push(name)
}
const at = ({ which, t, when }) =>
  when === 'waiting' ? frame('idle', 0, 0, undefined, undefined, 0, { which, t })
  : when === 'thinking' ? frame('ponder', t, 0, undefined, undefined, 0, undefined, false, { silly: { which, t, into: 1 } })
  : frame('done', t, 0, undefined, undefined, 0, undefined, false, { cheer: which })
const DARK = ['#1f1e1d', '#2a2927'], LIGHT = ['#faf9f5', '#ece9df']
strip(out, at, moments, { size: 2, across: EACH * 2, back: n => (n % (EACH * 2) < EACH ? DARK : LIGHT)[Math.floor(n / (EACH * 2)) % 2] })
rows.forEach((name, i) => console.log(`row ${i + 1}: ${name}`))
