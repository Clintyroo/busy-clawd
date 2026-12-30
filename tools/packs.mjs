// Packs the folders in costumes/ into hooks/ourpacks.ts, which is how they come with this copy of him: as part of his own
// code, so whoever installs him has them, with no files of their own.
//   node --no-warnings tools/packs.mjs            writes hooks/ourpacks.ts
//   node --no-warnings tools/packs.mjs --check    writes nothing, and fails if hooks/ourpacks.ts is not what it would write
// Each folder is a pack and goes by the folder's name, and each file in it is a costume or a team, checked exactly as his own
// checker checks one in ~/.claude/busy-clawd/costumes. One that is wrong, or a team with somebody in it who isn't there, stops it.
// A costume is known by the names of its folder and its file: whoever has it on or scheduled has it by those. So once a pack has
// gone out neither may be named anew. The "name" in the file, which is what the wardrobe shows, may.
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
})
const root = fileURLToPath(new URL('..', import.meta.url))
const load = name => import(pathToFileURL(`${root}hooks/${name}.ts`).href)
// None of these reads hooks/ourpacks.ts, so that it can be made where there is none yet.
const { isOurs, isOwn, isTeam, ourId, ownId, packIn, wearableFrom } = await load('format')
const [{ hangUp }, { gather }] = [await load('tailor'), await load('teams')]
const inOrder = all => all.sort((one, other) => (one < other ? -1 : 1))
const isJson = name => /\.json$/i.test(name) && !name.startsWith('.')
const top = readdirSync(`${root}costumes`, { withFileTypes: true })
const wrong = top.filter(one => one.isFile() && isJson(one.name)).map(({ name }) => `${name}: it is in no pack. Put it in a folder in costumes/`)
const packs = new Map()
for (const pack of inOrder(top.filter(one => one.isDirectory() && !one.name.startsWith('.')).map(({ name }) => name))) {
  const files = inOrder(readdirSync(`${root}costumes/${pack}`).filter(isJson))
  if (files.length === 0) continue
  const key = packIn(ourId('x', pack))
  if (packs.has(key)) wrong.push(`${pack}: there is another pack with the same name`)
  const its = { name: pack, costumes: new Map(), teams: new Map() }
  packs.set(key, its)
  for (const file of files) {
    const no = says => wrong.push(`${pack}/${file}: ${says}`)
    // They are named as somebody's own have to be, as a folder of somebody's own takes the place of the one here.
    if (!isOwn(ownId(file, pack))) { no('its name and that of its folder may only have letters, digits, spaces, - and _ in them'); continue }
    const name = ourId(file, pack).split('/')[1]
    if (its.costumes.has(name) || its.teams.has(name)) { no('there is another one with the same name'); continue }
    const found = wearableFrom(readFileSync(`${root}costumes/${pack}/${file}`, 'utf8'))
    if ('wrong' in found) no(found.wrong)
    else (isTeam(found.is) ? its.teams : its.costumes).set(name, found.is)
  }
}
const all = kind => Object.fromEntries([...packs].flatMap(([pack, its]) => [...its[kind]].map(([name, one]) => [ourId(name, pack), one])))
hangUp(all('costumes'), isOurs)
wrong.push(...gather(all('teams'), isOurs).missing.map(({ id, says }) => `${id.slice(id.indexOf(':') + 1)}: ${says}`))
if (wrong.length > 0) {
  console.error(wrong.join('\n'))
  process.exit(1)
}
// Each as a text that is read when the code loads: Claude Code takes a long text in much faster than as much written out as code.
const row = type => ([name, one]) => `      ${JSON.stringify(name)}: JSON.parse('${JSON.stringify(one).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}') as ${type},`
const text = [
  '// Made by tools/packs.mjs from the folders in costumes/. Not to be changed by hand: change the file there, and run that again.',
  "import type { Costume, Team } from './format'",
  '',
  '/** The packs that come with this copy of him, by what their folder is known as, and what is in each by the name of its file. */',
  'export const OUR_PACKS: Readonly<Record<string, { name: string; costumes: Readonly<Record<string, Costume>>; teams: Readonly<Record<string, Team>> }>> = {',
  ...[...packs].flatMap(([key, { name, costumes, teams }]) => [`  ${JSON.stringify(key)}: {`, `    name: ${JSON.stringify(name)},`, '    costumes: {', ...[...costumes].map(row('Costume')), '    },', '    teams: {', ...[...teams].map(row('Team')), '    },', '  },']),
  '}',
  '',
].join('\r\n')
const at = `${root}hooks/ourpacks.ts`
const said = [...packs.values()].map(({ name, costumes, teams }) => `${name} (${costumes.size} costumes, ${teams.size} teams)`).join(', ') || 'no packs'
// Claude Code loads no file of a mod that is over 1 MiB. Before that, this has to write several files.
if (Buffer.byteLength(text) > 1_000_000) {
  console.error(`hooks/ourpacks.ts would be ${Buffer.byteLength(text)} bytes, and a file of a mod may be 1 MiB at most`)
  process.exit(1)
}
if (process.argv.includes('--check')) {
  // However this checkout ends its lines.
  const plain = written => written.replaceAll('\r\n', '\n')
  const isSame = existsSync(at) && plain(readFileSync(at, 'utf8')) === plain(text)
  console.log(isSame ? `hooks/ourpacks.ts is up to date: ${said}` : 'hooks/ourpacks.ts is not what costumes/ would make. Run: node --no-warnings tools/packs.mjs')
  process.exit(isSame ? 0 : 1)
}
writeFileSync(at, text)
console.log(`hooks/ourpacks.ts: ${said}, ${text.length} characters`)
