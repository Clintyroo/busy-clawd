import { expect } from 'claude-code/testing'
import type { EngineInterface } from 'claude-code'
import { CREWS } from './crews'
import { isOwn } from './format'
import { layOutHis, lookAtOwn, ownFor, ownHere } from './own'
import { HIS, packOfTeam, packOfThing } from './packs'
import { test } from './patient'
import { asChanged, hisFiles, isAsItWas } from './shelf'
import { filmFor } from './takes'
import { terminal } from './terminal'
import { NOBODY, WARDROBE } from './wardrobe'

const [HOME, ROOT] = ['C:/Users/me/settings/busy-clawd', 'C:/mods/busy-clawd']
type Files = Map<string, { text: string; at: number }>
const at = (path: string): string => path.replaceAll('\\', '/')
/** A disk with what he comes with on it, and a store. */
const disk = (files: Files) => {
  const [store, state] = [new Map<string, unknown>(), new Map<string, unknown>()]
  const did: string[] = []
  const inside = (folder: string) => [...files].filter(([path]) => path.startsWith(`${at(folder)}/`)).map(([path, its]) => ({ rest: path.slice(folder.length + 1).split('/'), ...its }))
  const $ = {
    plugin: { root: ROOT },
    env: { get: async (name: string) => (name === 'CLAUDE_CONFIG_DIR' ? 'C:/Users/me/settings' : undefined) },
    clock: { after: () => ({ cancel: () => undefined }) },
    state: { get: async ({ key }: { key: string }) => ({ value: state.get(key), version: state.has(key) ? 1 : 0 }), set: async ({ key }: { key: string }, value: unknown) => (state.set(key, value), { isSet: true, version: 1 }) },
    store: { get: async (key: string) => store.get(key), set: async (key: string, value: unknown) => void store.set(key, structuredClone(value)) },
    fs: {
      exists: async (path: string) => files.has(at(path)) || inside(path).length > 0,
      read: async (path: string) => files.get(at(path))?.text ?? '',
      list: async (path: string) => {
        const its = inside(path)
        if (its.length === 0) throw new Error('ENOENT')
        return [
          ...[...new Set(its.flatMap(({ rest: [name = '', ...more] }) => (more.length > 0 ? [name] : [])))].map(name => ({ name, kind: 'dir', size: 0, mtimeMs: 0, isLink: false })),
          ...its.flatMap(({ rest: [name = '', ...more], text, at: mtimeMs }) => (more.length > 0 ? [] : [{ name, kind: 'file', size: text.length, mtimeMs, isLink: false }])),
        ]
      },
      copy: async (from: string, to: string) => {
        const one = files.get(at(from))
        if (one === undefined) throw new Error('ENOENT')
        did.push(`+${at(to).slice(HOME.length + 18)}`)
        // A disk may keep a date a little less exactly.
        files.set(at(to), { ...one, at: one.at + 0.4 })
      },
      remove: async (path: string) => (did.push(`-${at(path).slice(HOME.length + 18)}`), void files.delete(at(path))),
    },
  } as unknown as EngineInterface

  return { $, did: () => did.splice(0) }
}
const HAT = ['rrrrrrrrrrrrrrrrrrrrrrrr']
const his = (files: Files, path: string, what: object = { name: 'It', hat: { picture: HAT } }, when = 1_000_000): void => void files.set(`${ROOT}/costumes-desktop/${path}.json`, { text: JSON.stringify(what), at: when })
const comesWith = (): Files => {
  const files: Files = new Map()
  for (const path of ['Basic/top-hat', 'Basic/pirate-hat', 'Extra/wizards-hat']) his(files, path)
  his(files, 'Basic/gentleclawds', { name: 'Gentleclawds', team: { him: { hat: 'Top hat' }, minis: [{ hat: 'Top hat' }] } })

  return files
}
const mine = (path: string): string => `${HOME}/costumes-desktop/${path}.json`
const [TOP, PIRATE] = [{ hat: 'top' }, { hat: 'pirate' }]

test('everything he comes with has a file of its own, by a name that is right for one', () => {
  const files = [...hisFiles()]
  const many = (list: object): number => Object.keys(list).filter(id => !isOwn(id)).length
  expect([files.length, files.filter(([path]) => !/^(Basic|Extra)\/[a-z\d]+(-[a-z\d]+)*$/.test(path)).map(([path]) => path)]).toEqual([many(WARDROBE.hat) + many(WARDROBE.clothes) + many(WARDROBE.accessory) + many(CREWS), []])
  expect([packOfThing('hat', 'own:basic/x'), packOfTeam('own:extra/x'), packOfThing('hat', 'own:mine/x'), HIS.length]).toEqual(['basic', 'extra', 'own:mine', 2])
})
test('they are put into the folder once, and nothing is different for anybody', async () => {
  const files = comesWith()
  const { $, did } = disk(files)
  await layOutHis($)
  expect(did().sort()).toEqual(['+Basic/gentleclawds.json', '+Basic/pirate-hat.json', '+Basic/top-hat.json', '+Extra/wizards-hat.json'])
  await layOutHis($)
  expect([did(), Object.keys(ownHere().costumes), ownHere().packs, ownHere().broken, asChanged(TOP) === TOP]).toEqual([[], [], [], [], true])
})
test('one that somebody changes is worn instead, in a team as well, and one thrown away is gone', async () => {
  const files = comesWith()
  const { $, did } = disk(files)
  await layOutHis($)
  did()
  files.set(mine('Basic/top-hat'), { text: JSON.stringify({ name: 'Taller hat', hat: { picture: [...HAT, ...HAT] } }), at: 9_000_000 })
  files.delete(mine('Basic/pirate-hat'))
  files.set(mine('Basic/bee'), { text: JSON.stringify({ name: 'Bee', hat: { picture: HAT } }), at: 9_000_000 })
  await layOutHis($)
  // Neither is put back.
  expect([did(), Object.keys(ownHere().costumes).sort(), ownHere().packs]).toEqual([[], ['own:basic/bee', 'own:basic/top-hat'], []])
  expect([isAsItWas('hat', 'top'), isAsItWas('hat', 'pirate'), isAsItWas('hat', 'wizard'), asChanged(TOP), asChanged(PIRATE)]).toEqual([false, false, true, { hat: 'own:basic/top-hat' }, {}])
  const { everyone } = await ownFor($, { ...NOBODY, him: { ...TOP, clothes: 'tuxedo' }, minis: [PIRATE, {}, {}, {}, {}] }, {})
  expect([everyone.him, everyone.minis[0]]).toEqual([{ hat: 'own:basic/top-hat', clothes: 'tuxedo' }, {}])
  // As it was, and he has his own again.
  files.delete(mine('Basic/top-hat'))
  await lookAtOwn($)
  expect([isAsItWas('hat', 'top'), asChanged(TOP)]).toEqual([false, {}])
  for (const path of [...files.keys()].filter(path => path.startsWith(`${HOME}/costumes-desktop/Basic`))) files.delete(path)
  await layOutHis($)
  expect([did().sort(), isAsItWas('hat', 'top'), isAsItWas('hat', 'pirate')]).toEqual([['+Basic/gentleclawds.json', '+Basic/pirate-hat.json', '+Basic/top-hat.json'], true, true])
})
test('an update changes only what nobody has touched, and takes away what he has no more', async () => {
  const files = comesWith()
  const { $, did } = disk(files)
  await layOutHis($)
  did()
  files.set(mine('Basic/top-hat'), { text: JSON.stringify({ name: 'Mine now', hat: { picture: HAT } }), at: 9_000_000 })
  for (const path of ['Basic/top-hat', 'Basic/pirate-hat']) his(files, path, { name: 'New', hat: { picture: [...HAT, ...HAT] } }, 20_000_000)
  his(files, 'Extra/cone')
  files.delete(`${ROOT}/costumes-desktop/Extra/wizards-hat.json`)
  await layOutHis($)
  expect([did().sort(), files.get(mine('Basic/top-hat'))?.text.includes('Mine now'), asChanged(TOP), asChanged(PIRATE)]).toEqual([['+Basic/pirate-hat.json', '+Extra/cone.json', '-Extra/wizards-hat.json'], true, { hat: 'own:basic/top-hat' }, PIRATE])
})
test('in a terminal none of them are put anywhere, and a folder that can not be written to changes nothing', async () => {
  const files = comesWith()
  const { $, did } = disk(files)
  try {
    terminal.isHere = true
    await layOutHis($)
    expect(did()).toEqual([])
  } finally {
    terminal.isHere = false
  }
  Object.assign($.fs, { copy: async () => Promise.reject(new Error('EACCES')) })
  await layOutHis($)
  // He still has all of his, as none of it was ever there.
  expect(asChanged(TOP)).toBe(TOP)
})
test('one that never arrived was not thrown away, and comes the next time', async () => {
  const files = comesWith()
  const { $, did } = disk(files)
  const { copy } = $.fs
  // The disk is full after the first.
  let left = 1
  Object.assign($.fs, { copy: async (from: string, to: string) => ((left -= 1) >= 0 ? copy(from, to) : Promise.reject(new Error('ENOSPC'))) })
  await layOutHis($)
  expect([did().length, ['top', 'pirate', 'wizard'].filter(id => !isAsItWas('hat', id)), Object.keys(ownHere().costumes)]).toEqual([1, [], []])
  // Or Claude Code was closed halfway through, before anything was said to be there.
  Object.assign($.fs, { copy })
  await layOutHis($)
  expect([did().length, isAsItWas('hat', 'top'), Object.keys(ownHere().costumes)]).toEqual([3, true, []])
})
test('while a changed one is being read he still has his own on', async () => {
  const files = comesWith()
  const { $ } = disk(files)
  await layOutHis($)
  files.set(mine('Basic/top-hat'), { text: JSON.stringify({ name: 'Taller hat', hat: { picture: HAT } }), at: 9_000_000 })
  let answer = (_: string): void => undefined
  Object.assign($.fs, { read: async () => new Promise<string>(done => (answer = done)) })
  const looking = lookAtOwn($)
  for (let i = 0; i < 50; i++) await Promise.resolve()
  expect(asChanged(TOP)).toBe(TOP)
  answer(files.get(mine('Basic/top-hat'))?.text ?? '')
  await looking
  expect([asChanged(TOP), Object.keys(ownHere().costumes)]).toEqual([{ hat: 'own:basic/top-hat' }, ['own:basic/top-hat']])
})
test('in VS Code he is filmed in what somebody made of one of his, in the same folder as for the app', async () => {
  const files = comesWith()
  const { $ } = disk(files)
  await layOutHis($)
  const film = async (now: number): Promise<string> => {
    const { everyone, own } = await ownFor($, { ...NOBODY, him: TOP }, {})
    return filmFor({ act: 'idle', computer: 0, helpers: [], task: 'reply', most: 5, everyone, room: 0, ...(own !== undefined && { own }) } as unknown as Parameters<typeof filmFor>[0], now).source
  }
  const GREEN = '#12ab34'
  const before = await film(1_000_000)
  files.set(mine('Basic/top-hat'), { text: JSON.stringify({ name: 'Green hat', colors: { 1: GREEN }, hat: { picture: ['1'.repeat(24)] } }), at: 9_000_000 })
  await lookAtOwn($)
  // It is another film right away, though he does nothing new.
  expect([before.includes(GREEN), (await film(1_000_100)).includes(GREEN)]).toEqual([false, true])
})
