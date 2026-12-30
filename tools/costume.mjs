// Checks costume and team files with the mod's own checker and draws each one, without the app.
//   node tools/costume.mjs <pack folder with .json files> <folder for pictures> [name ...]
//   node tools/costume.mjs --packed <folder for pictures> [name ...]      the same for all that is packed in hooks/ourpacks.ts
// The folder's name is the pack's name. For each costume it prints what the checker says, him in it as letters, and
// writes <name>.png: from the front, from behind, at his computer and on a mini, on dark and on light.
// For a team file it writes all six of them.
import { registerHooks } from 'node:module'
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { basename, resolve } from 'node:path'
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
const hooks = fileURLToPath(new URL('../hooks', import.meta.url))
const [from, out, ...only] = process.argv.slice(2)
if (!from || !out) { console.log('usage: node tools/costume.mjs <pack folder, or --packed> <pictures folder> [name ...]'); process.exit(2) }
mkdirSync(out, { recursive: true })
const load = name => import(pathToFileURL(`${hooks}/${name}.ts`).href)
const { wearableFrom, isOurs, isOwn, isTeam, ourId, ownId, MOST_TEXT } = await load('format')
const { hangUp, hintsFor } = await load('tailor')
const { gather, namesFor } = await load('teams')
const { sheetOf, sheetOfTeam, lettersOf } = await load('proof')
const isPacked = from === '--packed'
const pack = isPacked ? '' : basename(resolve(from))
const files = isPacked ? [] : readdirSync(from).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5))
const [costumes, teams] = [{}, {}]
let bad = 0
const wrong = (name, says) => { bad++; console.log(`${name}: WRONG  ${says}`) }
for (const name of files) {
  const text = readFileSync(`${from}/${name}.json`, 'utf8')
  if (text.length > MOST_TEXT) { wrong(name, `it is too long: ${MOST_TEXT} characters is the most`); continue }
  const found = wearableFrom(text)
  if ('wrong' in found) wrong(name, found.wrong)
  else (isTeam(found.is) ? teams : costumes)[ownId(`${name}.json`, pack)] = found.is
}
if (isPacked) {
  for (const [folder, its] of Object.entries((await load('ourpacks')).OUR_PACKS)) {
    for (const [name, one] of Object.entries(its.costumes)) costumes[ourId(name, folder)] = one
    for (const [name, one] of Object.entries(its.teams)) teams[ourId(name, folder)] = one
  }
}
hangUp(costumes, isPacked ? isOurs : isOwn)
const made = gather(teams, isPacked ? isOurs : isOwn)
const nameOf = id => id.slice(id.lastIndexOf('/') + 1).replace(/^own:/, '')
const wanted = name => only.length === 0 || only.includes(name)
for (const [id, costume] of Object.entries(costumes)) {
  const name = files.find(f => ownId(`${f}.json`, pack) === id) ?? nameOf(id)
  if (!wanted(name)) continue
  const look = Object.fromEntries(['hat', 'clothes', 'accessory'].filter(slot => costume[slot] !== undefined).map(slot => [slot, id]))
  writeFileSync(`${out}/${name}.png`, Buffer.from(sheetOf(look), 'base64'))
  console.log(`${name}: ok  "${costume.name}"  ${Object.keys(look).join(', ')}  -> ${out}/${name}.png`)
  for (const hint of hintsFor(costume)) console.log('   hint:', hint)
  for (const row of lettersOf(look, costume.colors)) console.log('   ' + row)
}
for (const [id, team] of Object.entries(made.teams)) {
  const name = files.find(f => ownId(`${f}.json`, pack) === id) ?? nameOf(id)
  if (!wanted(name)) continue
  const about = made.missing.filter(one => one.id === id).map(({ says }) => says)
  writeFileSync(`${out}/${name}.png`, Buffer.from(sheetOfTeam(team), 'base64'))
  console.log(`${name}: ${about.length === 0 ? 'ok' : 'NOT ALL THERE'}  team "${team.name}"  -> ${out}/${name}.png`)
  for (const says of [...about, ...namesFor(about)]) console.log('   ' + says)
}
for (const { id, says } of made.missing.filter(one => !Object.hasOwn(made.teams, one.id))) wrong(nameOf(id), says)
process.exitCode = bad ? 1 : 0
