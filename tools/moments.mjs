// A close look at a part of one animation, for a flaw that lasts only a frame: a picture of every tenth of a second from one moment to another.
//   node tools/moments.mjs <folder with .json files> <picture to write .png> <name> <from, in tenths> <to, in tenths> [light]
// Eight moments to a row, left to right, larger than in tools/preview.mjs. The first is at <from>.
import { registerHooks } from 'node:module'
import { readFileSync, existsSync, rmSync } from 'node:fs'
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
const [from, out, name, first, last, light] = process.argv.slice(2)
if (!from || !out || !name || !(Number(last) >= Number(first))) { console.log('usage: node tools/moments.mjs <animations folder> <picture.png> <name> <from tenth> <to tenth> [light]'); process.exit(2) }
const load = file => import(pathToFileURL(`${hooks}/${file}.ts`).href)
const { actFrom, ownId } = await load('format')
const { teach, KIND_OF } = await load('puppet')
const { frame } = await load('scenes')
const found = actFrom(readFileSync(`${from}/${name}.json`, 'utf8'))
// A picture from an earlier run would look like this one's, so it goes.
if ('wrong' in found) { rmSync(out, { force: true }); console.log(`${name}: WRONG  ${found.wrong}; no picture, and an older ${out} is taken away`); process.exit(1) }
const id = ownId(`${name}.json`)
teach({ [id]: found.is })
const { turns } = KIND_OF[found.is.when]
const which = turns.findIndex(turn => turn.id === id)
// Only a waiting animation is drawn here: that is all of ours.
const at = t => frame('idle', 0, 0, undefined, undefined, 0, { which, t })
const moments = Array.from({ length: Math.round(Number(last) - Number(first)) + 1 }, (_, i) => Number(first) + i)
strip(out, at, moments, { size: 4, ...(light ? { back: ['#faf9f5', '#f0eee6'] } : {}) })
console.log(`${name}: ${moments.length} moments from ${first} to ${last} of ${turns[which].lasts} tenths, in ${out}`)
