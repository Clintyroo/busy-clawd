import type { On } from 'claude-code'
import { expect, mock } from 'claude-code/testing'
import type { Engine, FoundElement } from 'claude-code/testing'

import type { Everyone, Look } from '../types'
import { TEAMS } from './brought'
import { CREWS } from './crews'
import { costumeFrom, isOurs, isOwn, ourId, ownId } from './format'
import type { Costume } from './format'
import { OUR_PACKS } from './ourpacks'
// With this their teams stand among the others.
import './own'
import { test } from './patient'
import { dress, everyoneFrom, NOBODY, WARDROBE } from './wardrobe'
import { hangUp } from './tailor'
import { gather } from './teams'
import { timetableFrom } from './schedule'

// The packs that come with this copy of him, from the folders in `costumes/`: they are there for whoever has no files at all, they are
// nobody's own, and a folder of somebody's own by the same name takes the place of one.

const PACK = 'clawdgeons and dragons'
const NAME = 'Clawdgeons and Dragons'
/** All of them as his wardrobe lists them, and the ones beside that one. */
const NAMES = Object.values(OUR_PACKS).map(({ name }) => name)
const OTHERS = Object.entries(OUR_PACKS).filter(([folder]) => folder !== PACK)
const SLOTS = ['hat', 'clothes', 'accessory'] as const
const COSTUMES = Object.entries(OUR_PACKS).flatMap(([folder, { costumes }]) => Object.entries(costumes).map(([file, one]) => [ourId(file, folder), one] as const))
const whole = (id: string): Look => Object.fromEntries(SLOTS.filter(slot => Object.hasOwn(WARDROBE[slot], id)).map(slot => [slot, id]))
const HAT = { picture: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr'] }

test('each costume that comes with him hangs there as his own checker takes it, in every slot it has something for', () => {
  expect(COSTUMES.length > 0).toBe(true)
  for (const [id, one] of COSTUMES) {
    expect([id, costumeFrom(JSON.stringify(one))]).toEqual([id, { is: one }])
    expect([id, isOwn(id), Object.keys(whole(id))]).toEqual([id, false, SLOTS.filter(slot => one[slot] !== undefined)])
    // One in a folder of somebody's own could be called the same, which is how that takes its place.
    expect([id, isOwn(ownId(id.slice(id.indexOf('/') + 1), id.slice(id.indexOf(':') + 1, id.indexOf('/'))))]).toEqual([id, true])
  }
  for (const id of Object.keys(TEAMS)) expect([id, Object.values([CREWS[id]?.him, ...(CREWS[id]?.minis ?? [])]).every(look => Object.keys(look ?? {}).length > 0)]).toEqual([id, true])
})

test('they go by the names they always had, or whoever has one on or scheduled would lose it', () => {
  // More may come, but none of these may go, or be called anything else.
  const all = (packs: Readonly<Record<string, readonly string[]>>): string[] => Object.entries(packs).flatMap(([pack, names]) => names.map(name => `ours:${pack}/${name}`))
  const ids = all({
    [PACK]: ['barbarian', 'bard', 'cleric', 'druid', 'dungeon-master', 'fighter', 'monk', 'paladin', 'ranger', 'rogue', 'sorcerer', 'warlock', 'wizard'],
    'clawd of the rings': ['aragorn', 'balrog', 'boromir', 'frodo', 'gandalf', 'gimli', 'gollum', 'legolas', 'merry', 'orc', 'pippin', 'ringwraith', 'sam', 'saruman', 'sauron'],
    clawdwarts: ['bellatrix', 'dementor', 'dobby', 'draco', 'dumbledore', 'hagrid', 'harry', 'hermione', 'luna', 'mcgonagall', 'neville', 'ron', 'seeker', 'snape', 'sorting-hat', 'voldemort'],
  })
  const crews = all({
    [PACK]: ['roll-for-clawditiative', 'the-clawdventuring-party'],
    'clawd of the rings': ['one-claw-to-rule-them-all', 'second-breakfast', 'the-fellowship-of-the-claw'],
    clawdwarts: ['dumbledores-clawmy', 'he-who-must-not-be-clawed', 'the-staff-room'],
  })
  expect(ids.filter(id => Object.keys(whole(id)).length === 0)).toEqual([])
  expect(crews.filter(id => CREWS[id] === undefined)).toEqual([])
  expect([ids.length, crews.length]).toEqual([COSTUMES.length, Object.keys(TEAMS).length])
  const [wizard, bard] = [whole(`ours:${PACK}/wizard`), whole(`ours:${PACK}/bard`)]
  const kept: Everyone = { him: wizard, minis: [bard, {}, wizard, {}, {}] }
  expect(everyoneFrom(JSON.parse(JSON.stringify(kept)))).toEqual(kept)
  const crew = `ours:${PACK}/the-clawdventuring-party`
  const [entry] = timetableFrom({ entries: [{ id: 'e1', isOn: true, crew, everyone: kept, from: 0, to: 48, days: [1] }] }).entries
  expect(entry).toMatchObject({ crew, everyone: { him: CREWS[crew]?.him, minis: CREWS[crew]?.minis } })
})

test('what somebody makes comes and goes and leaves them hanging, and they do not mix unless a team asks for one by its pack', () => {
  const names = (): string => JSON.stringify([...SLOTS.map(slot => Object.keys(WARDROBE[slot])), Object.keys(CREWS)])
  const before = names()
  const mine = { name: 'Mine', colors: {}, hat: { ...HAT, down: 1 } } as Costume
  hangUp({ [`own:${PACK}/bard`]: mine, 'own:mine': mine })
  const { teams, missing } = gather({
    'own:gang': { name: 'Gang', him: 'mine', minis: [`${NAME}/wizard`, `${NAME}/bard`, { hat: `${NAME}/rogue`, clothes: 'Suit' }] },
    [`own:${PACK}/gang`]: { name: 'Gang', him: 'bard', minis: ['wizard'] },
  })
  // Theirs goes first, and without the name of a pack it is only ever one from their own.
  expect(teams['own:gang']).toMatchObject({ him: { hat: 'own:mine' }, minis: [whole(`ours:${PACK}/wizard`), { hat: `own:${PACK}/bard` }, { hat: `ours:${PACK}/rogue`, clothes: 'suit' }, whole(`ours:${PACK}/wizard`), { hat: `own:${PACK}/bard` }] })
  expect(missing).toEqual([{ id: `own:${PACK}/gang`, says: 'there is no costume “wizard”, so mini 1 has nothing on' }])
  // And a team that came with him wears what came with him.
  const party = gather(TEAMS, isOurs).teams[`ours:${PACK}/the-clawdventuring-party`]
  expect([party?.him, ...(party?.minis ?? [])].flatMap(look => Object.values(look ?? {})).every(isOurs)).toBe(true)
  hangUp({})
  gather({})
  dress()
  expect(names()).toBe(before)
})

// ---- In a session ----

const beside = { plugin: 'busy-clawd', component: 'BesidePrompt', requestId: 'site:beside-prompt', props: { maxColumns: 12, floatRows: 14, floatColumns: 150, isWorking: false, view: {} }, surface: 'desktop' } as const
const wardrobe = { plugin: 'busy-clawd', component: 'Pane', requestId: 'wardrobe', props: { title: 'Clawd’s wardrobe', isFocused: true, bodyColumns: 67, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} }, surface: 'desktop' } as const
type Files = Map<string, object>
const FOLDER = '/home/me/.claude/busy-clawd'
/** A path as it is written here. On Windows the engine makes `C:\home` of `/home` before it asks for it. */
const asHere = (path: string): string => (/^[a-z]:\\home\\/i.test(path) ? path.slice(2).replaceAll('\\', '/') : path)
const listed = (files: Files, folder: string) => {
  const inside = [...files.keys()].filter(path => path.startsWith(`${folder}/`)).map(path => path.slice(folder.length + 1).split('/'))

  return [...new Set(inside.map(([name = '', ...more]) => `${more.length > 0 ? 'dir' : 'file'}:${name}`))].map(one => ({ name: one.slice(one.indexOf(':') + 1), kind: one.startsWith('dir') ? ('dir' as const) : ('file' as const), size: 1, mtimeMs: 1, isLink: false }))
}
/** Stands in for Claude Code, with these files of somebody's own, and says what is kept. */
const engine = (on: On, files: Files, kept = new Map<string, unknown>()) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.env(on, { HOME: '/home/me' })
  on('agent.list', () => ({ value: [] }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  // Before the store, or it is not heard.
  on('store.set', { key: ['schedule', 'outfit', 'favourites'] }, async (_, e, next) => {
    const done = await next(e)
    if (done.value === undefined || done.value.isSet) kept.set(e.key, e.value)
    return done
  })
  mock.store(on, Object.fromEntries(kept))
  on('fs.exists', (_, e) => ({ value: listed(files, asHere(e.path)).length > 0 }))
  on('fs.list', (_, e) => ({ value: listed(files, asHere(e.path)) }))
  on('fs.read', (_, e) => ({ value: JSON.stringify(files.get(asHere(e.path))) }))

  return { clock, kept }
}
const start = ($: Engine) => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
/** The window, by what there is to press in it and to read. */
const opened = async ($: Engine, surface: 'desktop' | 'terminal' = 'desktop') => {
  const ui = await $.ui.mount({ ...wardrobe, surface } as typeof wardrobe)
  const all = async (kind: string): Promise<FoundElement[]> => (await ui.findAll({ type: 'Button' })).filter(({ key }) => key?.startsWith(`${kind}-`) === true)

  return {
    ui,
    names: async (kind: string): Promise<string[]> => (await all(kind)).map(({ props }) => String(props.label).replace(/, (showing|on now)$| \(on\)$/, '')),
    keys: async (kind: string): Promise<string[]> => (await all(kind)).map(({ key = '' }) => key.slice(kind.length + 1)),
    says: async (): Promise<string> => JSON.stringify([await ui.findAll({ type: 'Text' }), await ui.findAll({ type: 'Button' })]),
    press: async (...keys: string[]): Promise<void> => {
      for (const key of keys) await ui.press({ key })
    },
  }
}

test('whoever has no files at all finds the pack beside Basic and Extra on every tab, and it is not called theirs', async ($, on) => {
  const { clock } = engine(on, new Map())
  await start($)
  await clock.advance(100)
  const its = OUR_PACKS[PACK]
  const costumes = Object.values(its?.costumes ?? {})
  const teams = Object.values(its?.teams ?? {}).map(({ name }) => name)
  expect([costumes.length, teams]).toEqual([13, ['Roll for Clawditiative', 'The Clawdventuring Party']])
  for (const surface of ['desktop', 'terminal'] as const) {
    const { ui, names, says, press } = await opened($, surface)
    await press('tab-crews', `pack-ours:${PACK}`)
    expect([surface, await names('pack'), await names('crew')]).toEqual([surface, ['Basic', 'Extra', ...NAMES], teams])
    const said = await says()
    expect([said.includes('This pack is in'), said.includes('Yours are in'), said.includes('(yours)')]).toEqual([false, false, false])
    await press('who-0')
    // Whoever is in its teams wears one of its costumes, and so is there once.
    expect(await names('set')).toEqual(costumes.map(({ name }) => name))
    for (const slot of SLOTS) {
      await press(`tab-${slot}`)
      expect([slot, await names(slot)]).toEqual([slot, costumes.filter(one => one[slot] !== undefined).map(({ name }) => name)])
      expect((await says()).includes('This pack is in')).toBe(false)
    }
    await ui.unmount()
  }
})

test('they are worn, put on a mini, saved, found and scheduled as any other', async ($, on) => {
  const { clock, kept } = engine(on, new Map())
  await start($)
  await clock.advance(100)
  const { ui, names, keys, says, press } = await opened($)
  await press('who-0', `pack-ours:${PACK}`, `set-ours:${PACK}/wizard`, 'who-2', `set-ours:${PACK}/bard`, 'tab-hat', `hat-ours:${PACK}/rogue`)
  await clock.advance(100)
  const [wizard, bard] = [whole(`ours:${PACK}/wizard`), whole(`ours:${PACK}/bard`)]
  expect(kept.get('outfit')).toEqual({ him: wizard, minis: [{}, { ...bard, hat: `ours:${PACK}/rogue` }, {}, {}, {}] })
  // One costume in all three slots is said once.
  expect([(await says()).includes('Rogue, Bard'), (await says()).includes('Bard, Bard')]).toEqual([true, false])
  const party = `ours:${PACK}/the-clawdventuring-party`
  await press('tab-crews', `crew-${party}`, 'star', 'tab-favourites')
  await clock.advance(100)
  expect([await names('saved'), kept.get('favourites')]).toEqual([['The Clawdventuring Party'], [{ him: CREWS[party]?.him, minis: CREWS[party]?.minis }]])
  await press('tab-schedule', 'plan-add')
  expect((await keys('look')).filter(isOurs)).toEqual(Object.keys(TEAMS))
  await press(`look-${party}`, 'plan-save')
  await clock.advance(100)
  expect((kept.get('schedule') as { entries: object[] }).entries).toMatchObject([{ crew: party }])
  await ui.unmount()
})

test('a folder of somebody’s own by the same name is shown instead, however it is spelled, and what they had on from the other stays on', async ($, on) => {
  const theirs = `${FOLDER}/costumes/CLAWDGEONS and Dragons`
  const files: Files = new Map<string, object>([
    [`${theirs}/wizard.json`, { name: 'My wizard', hat: HAT, clothes: { picture: Array<string>(6).fill('u'.repeat(24)) } }],
    [`${theirs}/the-clawdventuring-party.json`, { name: 'My party', team: { him: 'wizard', minis: ['wizard'] } }],
  ])
  const wizard = whole(`ours:${PACK}/wizard`)
  const { clock, kept } = engine(on, files, new Map<string, unknown>([['outfit', { ...NOBODY, him: wizard }]]))
  await start($)
  await clock.advance(100)
  const { ui, names, keys, says, press } = await opened($)
  await press('tab-crews')
  expect([await names('pack'), await keys('pack')]).toEqual([['Basic', 'Extra', ...OTHERS.map(([, { name }]) => name), 'CLAWDGEONS and Dragons'], ['basic', 'extra', ...OTHERS.map(([folder]) => `ours:${folder}`), `own:${PACK}`]])
  await press(`pack-own:${PACK}`)
  expect([await names('crew'), (await says()).includes(`This pack is in ${theirs}`)]).toEqual([['My party'], true])
  await press('who-0')
  expect(await names('set')).toEqual(['My wizard'])
  // He still has on what he had, by its name, though it is on no card.
  expect((await says()).includes('Clawd: Wizard') || (await says()).includes('Wizard, being dressed')).toBe(true)
  await press('tab-schedule', 'plan-add')
  // Their team is there in place of ours of that pack, and the teams of the other packs as ever.
  expect((await keys('look')).filter(id => isOurs(id) || isOwn(id))).toEqual([`own:${PACK}/the-clawdventuring-party`, ...OTHERS.flatMap(([folder, { teams }]) => Object.keys(teams).map(file => ourId(file, folder)))])
  await press('plan-cancel')
  await ui.unmount()
  const him = await $.ui.mount(beside)
  await clock.advance(100)
  expect((await him.find({ type: 'Client' }))?.props.props).toMatchObject({ everyone: { ...NOBODY, him: wizard } })
  await him.unmount()
  // Without that folder the one that came with him is back.
  files.clear()
  await $.turn.start({ text: 'x', turnId: 't1' } as never).catch(() => undefined)
  await clock.advance(100)
  const again = await opened($)
  await again.press('tab-crews')
  expect(await again.names('pack')).toEqual(['Basic', 'Extra', ...NAMES])
  expect(kept.get('outfit')).toEqual({ ...NOBODY, him: wizard })
  await again.ui.unmount()
})

test('his drawing knows them by itself, for him and for a mini, so nothing is handed over', async ($, on) => {
  const [ranger, bard] = [whole(`ours:${PACK}/ranger`), whole(`ours:${PACK}/bard`)]
  const everyone: Everyone = { him: ranger, minis: [bard, bard, bard, bard, bard] }
  engine(on, new Map(), new Map<string, unknown>([['outfit', everyone]]))
  await start($)
  const ui = await $.ui.mount(beside)
  for (let i = 0; i < 90; i++) await ui.advance(33)
  const props = (await ui.find({ type: 'Client' }))?.props.props as Record<string, unknown>
  expect([Object.hasOwn(props, 'own'), Object.hasOwn(props, 'parcel'), props.everyone]).toEqual([false, false, everyone])
  // The green of the ranger, which nothing else of him has.
  const boxes = await ui.findAll({ type: 'Box', in: 'clawd-0' })
  expect(boxes.some(({ props: { backgroundColor } }) => backgroundColor === OUR_PACKS[PACK]?.costumes.ranger?.colors.s)).toBe(true)
  await ui.unmount()
})
