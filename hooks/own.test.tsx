import type { EngineInterface, On } from 'claude-code'
import { expect, mock } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import type { Doing, Everyone, Look } from '../types'
import { actFrom, costumeFrom, hintsFor, hintsForAct, isOwn, LASTS } from './format'
import type { Act, Costume } from './format'
import { CREWS } from './crews'
import { IDLE, IDLES } from './idles'
import { plain, readJson, Wrong } from './json'
import { begin, betweenOf, dropOf, hear, idleOf, move, tick, timeOf } from './motion'
import type { Live } from './motion'
import { handOver, lookAtOwn, ownFolder, ownFor, ownHere } from './own'
import { test } from './patient'
import { HEIGHT, LEFT, MOST_PARTS, WIDTH } from './pixels'
import type { Part } from './pixels'
import { lettersOf, sheetOf, sheetOfAct } from './proof'
import { teach } from './puppet'
import { pickPlace, tickedOf } from './repertoire'
import { CHEER, frame } from './scenes'
import { hangUp } from './tailor'
import { dress, everyoneFrom, isSameEveryone, NOBODY, WARDROBE } from './wardrobe'

// What people make themselves: a file can do nothing but draw, a broken one takes nothing else with it, and a simple picture
// just works wherever he is.

const got = <T,>(found: { is: T } | { wrong: string }): T => {
  if ('wrong' in found) throw new Error(found.wrong)
  return found.is
}
const wrongIn = (found: object): string => ('wrong' in found ? String(found.wrong) : 'nothing')
const costume = (parts: object): Costume => got(costumeFrom(JSON.stringify({ name: 'It', ...parts })))
const act = (parts: object): Act => got(actFrom(JSON.stringify({ name: 'It', when: 'waiting', steps: [{ takes: 5 }], ...parts })))
/** Has these there for as long as a test needs them. */
const withOwn = (costumes: Readonly<Record<string, Costume>>, acts: Readonly<Record<string, Act>>, run: () => void): void => {
  hangUp(costumes)
  teach(acts)
  try {
    run()
  } finally {
    hangUp({})
    teach({})
  }
}
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

const HAT = { picture: ['..rrrr..', '.rrrrrr.', 'rrrrrrrr'] }
const HOOD = { down: 10, picture: [...Array<string>(4).fill('g'.repeat(28)), ...Array<string>(8).fill(`gggg${'.'.repeat(20)}gggg`)] }
const SUIT = { picture: Array<string>(6).fill(`uuuu${'w'.repeat(16)}uuuu`) }
const WIDER = { picture: Array<string>(6).fill('a'.repeat(30)) }
const ONESIE = { up: 12, picture: [...Array<string>(5).fill('c'.repeat(24)), ...Array<string>(7).fill(`cc${'.'.repeat(20)}cc`), ...Array<string>(6).fill('c'.repeat(24))] }
const HELD = { on: 'hand', picture: ['yyyy', 'yyyy', '.tt.', '.tt.'] }
const THINGS: Readonly<Record<string, Costume>> = {
  'own:hat': costume({ hat: HAT }),
  'own:hood': costume({ hat: HOOD }),
  'own:suit': costume({ clothes: SUIT }),
  'own:wider': costume({ clothes: WIDER }),
  'own:onesie': costume({ clothes: ONESIE }),
  'own:held': costume({ accessory: HELD }),
  'own:specs': costume({ accessory: { on: 'eyes', picture: ['kkkkkkkk......kkkkkkkk', 'k......kkkkkkkk......k', 'k......k......k......k', 'k......k......k......k', 'k......k......k......k', 'kkkkkkkk......kkkkkkkk'] } }),
  'own:beard': costume({ accessory: { on: 'nose', picture: ['dddddddd', '.dddddd.'] } }),
  'own:scarf': costume({ accessory: { on: 'neck', picture: ['r'.repeat(26), 'r'.repeat(26)] } }),
  'own:wing': costume({ accessory: { on: 'back', picture: ['..pppp', 'pppppp', '..pppp'] } }),
  'own:all': costume({ hat: HAT, clothes: SUIT, accessory: HELD }),
}
const LOOKS: readonly Look[] = Object.entries(THINGS).map(([id, one]) => Object.fromEntries((['hat', 'clothes', 'accessory'] as const).filter(slot => one[slot] !== undefined).map(slot => [slot, id])))

const JUGGLES = { things: { ball: { picture: ['rr', 'rr'] } }, steps: [{ takes: 6, arms: [2, 2], move: { ball: [26, 13] } }, { repeat: 3, steps: [{ takes: 7, eyes: [0, -2], move: { ball: [-3, 13, 16] } }, { takes: 7, move: { ball: [26, 13, 16] } }] }] }
const EVERYTHING = {
  things: { above: { comes: 'above', onHead: true, picture: ['oo', 'oo'] }, grown: { comes: 'grows', picture: ['.g.', 'ggg'] }, behind: { behind: true, picture: ['bbbb', 'bbbb'] } },
  steps: [
    { takes: 8, look: 'shut', eyes: [3, 3], arms: [9, -2], feet: [3, 0, 3, 0], lean: 3, dip: 4, walk: -12, mouth: 5, move: { above: [11, 0], grown: [40, 0], behind: [-6, 20] } },
    { takes: 9, pace: 'even', jump: 12, look: 'happy', eyes: [-3, -3], arms: [-2, 9], lean: -3, dip: -3, walk: 12, move: { behind: 'away' } },
    { takes: 6, pace: 'faster', look: 'open' },
    { takes: 6, pace: 'slower', move: { grown: [30, 10] } },
  ],
}
const ACTS: Readonly<Record<string, Act>> = { 'own:juggles': act(JUGGLES), 'own:everything': act(EVERYTHING), 'own:cheers': act({ ...EVERYTHING, when: 'finished', steps: EVERYTHING.steps.slice(0, 3) }) }

// ---- Reading a file ----

test('a file is read as JSON, with a comma too many and a remark in it, and what is wrong is said with its line', () => {
  expect(readJson('{ "a": [1, -2.5, true, null, "x\\u0041\\n",], // so\n "b": {} }')).toEqual({ a: [1, -2.5, true, null, 'xA\n'], b: {} })
  const wrong = (text: string): string => {
    try {
      readJson(text)
    } catch (error) {
      return error instanceof Wrong ? error.message : `threw ${String(error)}`
    }
    return 'nothing'
  }
  expect(wrong('{\n "a": 1\n "b": 2\n}')).toBe('line 3: there is a comma missing before this')
  expect(wrong('{\n "a": "x\n}')).toBe('line 2: the " at the end of a text is missing')
  expect(wrong('{\n "a" 1 }')).toBe('line 2: there is a : missing after “a”')
  expect(wrong('{ "a": [1, 2 ')).toBe('line 1: the ] at the end is missing')
  expect(wrong('')).toBe('line 1: something is missing at the end')
  expect(wrong('{ "a": 1, "a": 2 }')).toBe('line 1: “a” is there twice')
  for (const name of ['__proto__', 'constructor', 'prototype']) expect(wrong(`{ "${name}": {} }`)).toBe('line 1: nothing can have this name')
  expect(wrong('['.repeat(50))).toBe('line 1: this goes too deep')
})

test('whatever is in a file, he says what is wrong with it and never falls over it', () => {
  let seed = 7
  const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647
  const whole = [JSON.stringify({ name: 'It', colors: { q: '#123456' }, hat: HAT, clothes: ONESIE, accessory: HELD }), JSON.stringify({ name: 'It', when: 'waiting', ...EVERYTHING })]
  const bits = ['"', '{', '}', '[', ']', ',', ':', '-1', '1e9', 'null', 'true', '\\', '\n', '"\u202e"', '__proto__', '9'.repeat(400), '.', 'é', '\u0000']
  for (let i = 0; i < 3000; i++) {
    const text = whole[i % 2] ?? ''
    const at = Math.floor(random() * text.length)
    const cut = text.slice(0, at) + (bits[Math.floor(random() * bits.length)] ?? '') + text.slice(at + Math.floor(random() * 4))
    for (const from of [costumeFrom, actFrom]) {
      const found: object = from(cut)
      const says = wrongIn(found)
      if ('wrong' in found && (says === 'nobody can make sense of it' || /[\p{C}]/u.test(says))) throw new Error(`${cut}\n${says}`)
    }
  }
})

test('it says what is wrong and where, in words', () => {
  const hat = (parts: object): string => wrongIn(costumeFrom(JSON.stringify({ name: 'It', hat: { ...HAT, ...parts } })))
  expect(hat({ picture: ['rrr', 'rrrr', 'rrrr', 'rrrrr'] })).toBe('hat: row 1 has 3 letters, row 4 has 5 letters, and the others have 4')
  expect(wrongIn(costumeFrom(JSON.stringify({ name: 'It', hat: { picture: ['!!'] }, clothes: { picture: ['rr'] } })))).toBe('hat, row 1 has a “!” in it, and there is no color for that. clothes is 2 wide, and it has to be 24 to 30')
  expect(hat({ picture: ['rr!r'] })).toBe('hat, row 1 has a “!” in it, and there is no color for that')
  expect(hat({ picture: Array<string>(12).fill('rrrr') })).toContain('stands 11 rows above his head, and 10 is the most')
  expect(hat({ picture: ['r'.repeat(40)] })).toBe('hat is 40 wide, and it has to be 2 to 36')
  expect(hat({ picture: ['....'] })).toBe('hat has nothing in it')
  expect(hat({ picture: Array.from({ length: 10 }, (_, i) => (i % 2 === 0 ? 'rb' : 'br').repeat(8)) })).toContain('is too fine: it comes to 160 pieces')
  expect(hat({ colour: 1 })).toBe('hat: there is no “colour”, only picture, back, down')
  expect(wrongIn(costumeFrom('{ "name": "It" }'))).toContain('there is nothing to wear in it')
  expect(wrongIn(costumeFrom(JSON.stringify({ hat: HAT })))).toContain('it needs a name')
  expect(wrongIn(costumeFrom(JSON.stringify({ name: 'It', colors: { q: 'url(x)' }, hat: HAT })))).toBe('colors: q has to be a color such as "#f2bd4b"')
  expect(wrongIn(costumeFrom(`{ "name": "${'x'.repeat(21_000)}" }`))).toContain('it is too long')
  const steps = (...all: object[]): string => wrongIn(actFrom(JSON.stringify({ name: 'It', when: 'waiting', things: JUGGLES.things, steps: all })))
  expect(steps({ takes: 5, arms: [0, 20] })).toBe('step 1: arms has to be a number from -2 to 9')
  expect(steps({ takes: 5 }, { takes: 5, move: { bll: [0, 0] } })).toBe('step 2: move: there is no “bll”, only ball')
  expect(steps({ takes: 5, move: { ball: [90, 0] } })).toBe('step 1: ball: the first number has to be a number from -24 to 48')
  expect(steps({ repeat: 3, steps: [{ takes: 50 }] })).toBe('steps take 156 tenths of a second with his way back, and 110 is the most for "waiting"')
  expect(steps({ repeat: 2, steps: [{ repeat: 2, steps: [{ takes: 1 }] }] })).toContain('is a repeat in a repeat')
})

test('of a file nothing is taken over but what is known, and a name is only ever a short line of text', () => {
  const { name } = costume({ name: '  <b>Bee</b>\n\u202e\u0007 of the whole wide world  ' })
  expect([name.length <= 30, /[\p{C}\n]/u.test(name)]).toEqual([true, false])
  expect(plain('a\u001b[31mb')).toBe('a [31mb')
  expect(Object.keys(costume({ hat: HAT }))).toEqual(['name', 'colors', 'hat'])
  expect([isOwn('own:bee'), isOwn('own:Ünï 2-_'), isOwn('own:'), isOwn('own:../x'), isOwn('own:a.b'), isOwn('santa')]).toEqual([true, true, false, false, false, false])
})

// ---- On him ----

const WORK = { act: 'code', t: 45 } as const
/** Him in all kinds of places, and a mini, in this. */
const everywhere = (outfit: Look): Part[][] => [
  ...IDLES.slice(0, 27).flatMap(({ lasts }, which) => [0.2, 0.5, 0.8].map(q => frame('idle', 0, 0, undefined, undefined, 0, { which, t: lasts * q }, false, { outfit }))),
  ...[0, 1, 2, 3, 4].map(computer => frame('code', 45, computer, WORK, undefined, 0, undefined, false, { outfit })),
  frame('compact', 20, 0, undefined, undefined, 0, undefined, false, { outfit }),
  frame('sleep', 90, 0, undefined, undefined, 0, undefined, false, { outfit }),
  frame('ponder', 45, 0, undefined, undefined, 0, undefined, false, { outfit }),
  frame('done', 5, 0, undefined, undefined, 0, undefined, false, { outfit, cheer: 0 }),
]
test('a simple picture shows wherever he is, on him and on a mini, and stays inside his space', () =>
  withOwn(THINGS, {}, () => {
    for (const look of LOOKS) {
      const bare = everywhere({})
      everywhere(look).forEach((parts, i) => {
        if (parts.length > MOST_PARTS) throw new Error(`${JSON.stringify(look)} ${i}: ${parts.length} parts`)
        for (const [x, y, w, h, color] of parts) if (x < 0 || y < 0 || x + w > WIDTH || y + h > HEIGHT || w <= 0 || h <= 0 || !/^#[\da-f]{6}$/.test(color)) throw new Error(`${JSON.stringify(look)} ${i}: ${JSON.stringify([x, y, w, h, color])}`)
      })
      expect(same(everywhere(look), bare)).toBe(false)
      const mini = (wears: Look): Part[] => frame('code', 45, 0, WORK, { helpers: [{ id: 0, age: 60, place: 0, wears }], room: 1 })
      expect(same(mini(look), mini({}))).toBe(false)
    }
  }))

test('his eyes stay in the hole of a hood, and from behind it is closed', () =>
  withOwn(THINGS, {}, () => {
    for (const [look, from, to, high] of [[{ hat: 'own:hood' }, 2, 22, 2], [{ clothes: 'own:onesie' }, 2, 22, 3]] as const) {
      for (const which of ['around', 'box', 'butterfly'].map(id => IDLES.findIndex(one => one.id === id)))
        for (let t = 0; t < 30; t += 1.5) {
          const parts = frame('idle', 0, 0, undefined, undefined, 0, { which, t }, false, { outfit: look })
          const [body] = parts.filter(([, , w, , color]) => w === 24 && color === '#d97757')
          const eyes = parts.filter(([, , w, h, color]) => color === '#1f1e1d' && w === 2 && h === 4)
          for (const [x, y] of eyes) if (body === undefined || x < body[0] + from || x + 2 > body[0] + to || y < body[1] + high) throw new Error(`${which} ${t}: ${x} ${y}`)
        }
    }
    const back = frame('idle', 0, 0, undefined, undefined, 0, { which: IDLES.findIndex(({ id }) => id === 'turn'), t: 20 }, false, { outfit: { hat: 'own:hood' } })
    const on = back.findLast(([x, y, w, h]) => x <= LEFT + 24 && x + w > LEFT + 24 && y <= 34 && y + h > 34)
    expect(on?.[4]).toBe('#62b96c')
  }))

test('one whose file is gone is as if there was nothing in that slot, but it stays picked', () => {
  const picked = everyoneFrom({ him: { hat: 'own:hat', clothes: 'suit' }, minis: [{ hat: 'own:hat' }, {}, {}, {}, {}] })
  expect([picked.him.hat, picked.minis[0].hat]).toEqual(['own:hat', 'own:hat'])
  expect(isSameEveryone(picked, everyoneFrom(JSON.parse(JSON.stringify(picked))))).toBe(true)
  expect(everyoneFrom({ him: { hat: 'nobody-made-this' } }).him).toEqual({})
  expect(everywhere(picked.him).map(parts => JSON.stringify(parts))).toEqual(everywhere({ clothes: 'suit' }).map(parts => JSON.stringify(parts)))
  withOwn(THINGS, {}, () => expect(same(everywhere(picked.him), everywhere({ clothes: 'suit' }))).toBe(false))
  // Worked out while it was there, and forgotten again.
  expect(same(everywhere(picked.him), everywhere({ clothes: 'suit' }))).toBe(true)
  dress()
})

test('all that he had before is there as it was, in the same order, whatever hangs beside it', () => {
  const names = (): string => JSON.stringify([Object.keys(WARDROBE.hat), Object.keys(WARDROBE.clothes), Object.keys(WARDROBE.accessory), IDLES.map(({ id }) => id), CHEER.turns.map(({ id }) => id)])
  const drawn = (): string => JSON.stringify(Object.values(CREWS).map(({ him }) => everywhere(him).slice(0, 6)))
  const [before, looked] = [names(), drawn()]
  withOwn(THINGS, ACTS, () => {
    expect(Object.keys(WARDROBE.hat).filter(id => !isOwn(id))).toEqual((JSON.parse(before) as string[][])[0] ?? [])
    expect(drawn()).toBe(looked)
  })
  expect(names()).toBe(before)
})

// ---- What he does ----

const doing = (one: Doing['act']): Doing => ({ act: one, task: 'code', computer: 0, helpers: [], born: 9 })
const draw = (live: Live): Part[] => frame(live.scene, timeOf(live), live.computer, live.shown, undefined, dropOf(live), idleOf(live), false, betweenOf(live))
/** Has him do one of his own, from its beginning. */
const doingOne = (id: string, him: Look): Live => {
  const live = begin(doing('idle'), { ...NOBODY, him })
  live.untilIdle = Number.POSITIVE_INFINITY
  live.idle = { which: IDLES.findIndex(one => one.id === id), t: 0, free: 0 }
  return live
}
const HATS: readonly Look[] = [{}, { hat: 'wizard' }, { hat: 'space', clothes: 'bee', accessory: 'wings' }]

test('an animation begins and ends with him just standing there, whatever its last step says, and is over in time', () =>
  withOwn({}, ACTS, () => {
    for (const outfit of HATS) {
      const stands = JSON.stringify(frame('idle', 0, 0, undefined, undefined, 0, undefined, false, { outfit }))
      for (const [which, { id, lasts }] of IDLES.entries()) {
        if (!isOwn(id)) continue
        expect(lasts <= LASTS.waiting).toBe(true)
        for (const t of [0, lasts]) expect(JSON.stringify(frame('idle', 0, 0, undefined, undefined, 0, { which, t }, false, { outfit }))).toBe(stands)
        for (let t = 0; t <= lasts; t += 1 / 3) for (const into of [1, 0.5]) for (const [x, y, w, h] of frame('idle', 0, 0, undefined, undefined, 0, { which, t, into }, false, { outfit })) if (x < 0 || y < 0 || x + w > WIDTH || y + h > HEIGHT) throw new Error(`${id} ${t}`)
      }
      for (const [cheer, { id, lasts }] of CHEER.turns.entries()) {
        if (!isOwn(id)) continue
        expect(lasts <= LASTS.finished).toBe(true)
        const at = (t: number, which: number): string => JSON.stringify(frame('done', t, 0, undefined, undefined, 0, undefined, false, { outfit, cheer: which }))
        for (const t of [0, lasts, 40]) expect(at(t, cheer)).toBe(at(t, -1))
      }
    }
  }))

/** How much further something is from one picture to the next than it could have moved, by its color, in his pixels. */
const jumpOf = (before: readonly Part[], after: readonly Part[]): number => {
  const boxOf = (parts: readonly Part[], ink: string): number[] => {
    const its = parts.filter(([, , , , color]) => color === ink)
    return its.length === 0 ? [] : [Math.min(...its.map(([x]) => x)), Math.min(...its.map(([, y]) => y))]
  }
  const inks = new Set([...before, ...after].map(([, , , , color]) => color))
  return Math.max(0, ...[...inks].map(ink => {
    const [one, other] = [boxOf(before, ink), boxOf(after, ink)]
    return one.length === 0 || other.length === 0 ? 0 : Math.max(...one.map((at, i) => Math.abs(at - (other[i] ?? 0))))
  }))
}
test('called away in the middle he goes back without a jump, and every thing the way it came', () =>
  withOwn({}, ACTS, () => {
    for (const id of ['own:juggles', 'own:everything'])
      for (const him of HATS)
        for (let cut = 6; cut < 120; cut += 9) {
          const live = doingOne(id, him)
          let last: Part[] | undefined
          for (let i = 0; i < cut + 20; i++) {
            if (i === cut) hear(live, doing('ponder'))
            if (i % 3 === 0) tick(live, false)
            move(live, 0, false)
            const parts = draw(live)
            if (last !== undefined && i > cut && live.idle !== undefined && jumpOf(last, parts) > 12) throw new Error(`${id} cut at ${cut}: ${jumpOf(last, parts)} at ${i}`)
            last = parts
          }
          expect([live.idle, live.scene]).toEqual([undefined, 'ponder'])
        }
  }))

test('one takes its turn with the others, and keeps its place in the list for as long as he may be in the middle of it', () =>
  withOwn({}, ACTS, () => {
    expect(tickedOf(IDLE, {}).filter(({ id }) => isOwn(id))).toHaveLength(2)
    const places = Object.fromEntries(IDLES.map(({ id }, i) => [id, i]))
    teach({ 'own:new': ACTS['own:juggles'] as Act, 'own:everything': ACTS['own:everything'] as Act }, true)
    expect([IDLES[places['own:juggles'] ?? -1]?.isGone, IDLES[places['own:everything'] ?? -1]?.id, IDLES.at(-1)?.id]).toEqual([true, 'own:everything', 'own:new'])
    expect(tickedOf(IDLE, {}).map(({ id }) => id)).not.toContain('own:juggles')
    for (let i = 0; i < 200; i++) if (pickPlace(IDLE, {}) === places['own:juggles']) throw new Error('it is gone')
    teach({}, true)
    teach({})
    expect(IDLES).toHaveLength(27)
  }))

test('Claude is told how it looks, in letters and in a picture, and what could be better', () =>
  withOwn(THINGS, ACTS, () => {
    const letters = lettersOf({ hat: 'own:hat' }, {})
    expect(new Set(letters.map(row => row.length)).size).toBe(1)
    expect([letters[0]?.includes('rrrr'), letters.some(row => row.includes('ii'))]).toEqual([true, true])
    for (const sheet of [sheetOf({ hat: 'own:hood', clothes: 'own:suit' }), sheetOfAct('waiting', IDLES.length - 1), sheetOfAct('finished', CHEER.turns.length - 1)]) expect([sheet.startsWith('iVBORw0KGgo'), sheet.length < 40_000]).toEqual([true, true])
    expect(hintsFor(costume({ clothes: { up: 10, picture: Array<string>(16).fill('k'.repeat(24)) } })).join()).toContain('something dark is right behind them')
    expect(hintsFor(costume({ hat: HOOD }))).toEqual([])
    expect(hintsForAct(act({ things: { far: { picture: ['rr'] } }, steps: [{ takes: 9, move: { far: [-20, 0] } }, { takes: 1, move: { far: [40, 0] } }] })).join()).toContain('looks like a jump')
  }))

// ---- In a session ----

const beside = { plugin: 'busy-clawd', component: 'BesidePrompt', requestId: 'site:beside-prompt', props: { maxColumns: 12, floatRows: 14, floatColumns: 150, isWorking: false, view: {} }, surface: 'desktop' } as const
const wardrobe = { plugin: 'busy-clawd', component: 'Pane', requestId: 'wardrobe', props: { title: 'Clawd’s wardrobe', isFocused: true, bodyColumns: 67, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} }, surface: 'desktop' } as const
type Files = Map<string, { text: string; at: number }>
const FOLDER = '/home/me/.claude/busy-clawd'
/** Stands in for Claude Code, with these files, and keeps count of what is done to them. */
const engine = (on: On, files: Files, kept = new Map<string, unknown>()): { clock: ReturnType<typeof mock.clock>; read: string[]; kept: Map<string, unknown> } => {
  const clock = mock.clock(on, { now: 1_000_000 })
  const read: string[] = []
  mock.env(on, { HOME: '/home/me' })
  on('agent.list', () => ({ value: [] }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('store.get', (_, e) => ({ value: kept.get(e.key) }))
  on('store.set', (_, e) => {
    kept.set(e.key, e.value)
    return { value: undefined }
  })
  on('fs.list', (_, e) => {
    const its = [...files].filter(([path]) => path.startsWith(`${e.path}/`))
    if (its.length === 0) throw new Error(`fs.list ${e.path} failed: ENOENT`)
    return { value: its.map(([path, { text, at }]) => ({ name: path.slice(e.path.length + 1), kind: 'file' as const, size: text.length, mtimeMs: at, isLink: false })) }
  })
  on('fs.read', (_, e) => {
    read.push(e.path)
    return { value: files.get(e.path)?.text ?? '' }
  })

  return { clock, read, kept }
}
const start = ($: Engine) => $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
const file = (what: object, at = 1): { text: string; at: number } => ({ text: JSON.stringify(what), at })
const worn = (him: Look): Everyone => ({ ...NOBODY, him })

test('whoever made nothing themselves has nothing more to do with it: he is told what he always was', async ($, on) => {
  const { clock, read } = engine(on, new Map())
  await start($)
  const ui = await $.ui.mount(beside)
  await clock.advance(100)
  const props = (await ui.find({ type: 'Client' }))?.props.props as Record<string, unknown>
  expect([Object.hasOwn(props, 'own'), Object.hasOwn(props, 'parcel'), read]).toEqual([false, false, []])
  await ui.unmount()
})

test('a file in the folder is in the wardrobe, marked as yours, and a broken one is left out with a sentence, and the others are there', async ($, on) => {
  const files: Files = new Map([
    [`${FOLDER}/costumes/bee keeper.json`, file({ name: 'Beekeeper', hat: HAT, clothes: SUIT })],
    [`${FOLDER}/costumes/robot.json`, file({ name: 'Robot', hat: { picture: ['rr', 'r'] } })],
    [`${FOLDER}/costumes/notes.txt`, { text: 'not this one', at: 1 }],
    [`${FOLDER}/animations/nod.json`, file({ name: 'Nods', when: 'waiting', steps: [{ takes: 5, dip: 2 }] })],
  ])
  const { clock, read } = engine(on, files)
  await start($)
  await clock.advance(100)
  const ui = await $.ui.mount(wardrobe)
  const says = async (): Promise<string> => JSON.stringify([await ui.findAll({ type: 'Button' }), await ui.findAll({ type: 'Text' })])
  await ui.press({ key: 'tab-hat' })
  const hats = await says()
  expect([hats.includes('Beekeeper (yours)'), hats.includes('robot.json is left out: hat: row 2 has 1 letters, and the other 2'), hats.includes(`${FOLDER}/costumes`), hats.includes('Wizard')]).toEqual([true, true, true, true])
  await ui.press({ key: 'hat-own:bee keeper' })
  await ui.press({ key: 'side-animations' })
  await ui.press({ key: 'kind-idle' })
  const acts = await says()
  expect([acts.includes('Nods (yours)'), acts.includes('28 of 28'), acts.includes('robot.json')]).toEqual([true, true, false])
  expect(read.sort()).toEqual([`${FOLDER}/animations/nod.json`, `${FOLDER}/costumes/bee keeper.json`, `${FOLDER}/costumes/robot.json`])
  // Looked at again, nothing that hasn't changed is read again.
  await $.turn.start({ text: 'x', turnId: 't1' } as never).catch(() => undefined)
  await clock.advance(100)
  expect(read).toHaveLength(3)
  await ui.unmount()
})

test('his drawing has on what somebody made themselves, though it was only told a stamp', async ($, on) => {
  const files: Files = new Map([
    [`${FOLDER}/costumes/one.json`, file({ name: 'One', hat: HAT })],
    [`${FOLDER}/costumes/other.json`, file({ name: 'Other', hat: HAT })],
  ])
  const { clock } = engine(on, files, new Map<string, unknown>([['outfit', worn({ hat: 'own:one', clothes: 'own:not-here' })]]))
  await start($)
  const ui = await $.ui.mount(beside)
  for (let i = 0; i < 90; i++) await ui.advance(33)
  const props = (await ui.find({ type: 'Client' }))?.props.props as Record<string, unknown>
  expect([typeof props.own, Object.hasOwn(props, 'parcel'), props.everyone]).toEqual(['string', false, worn({ hat: 'own:one' })])
  const boxes = await ui.findAll({ type: 'Box', in: 'clawd-0' })
  expect(boxes.some(({ props: { backgroundColor } }) => backgroundColor === '#c8323c')).toBe(true)
  await clock.advance(10)
  await ui.unmount()
})

/** As little of the engine as it takes to look into a folder. */
const folderOnly = (files: Files): { $: EngineInterface; is: { broken: boolean }; listed: () => number } => {
  const held = new Map<string, unknown>()
  const is = { broken: false }
  let many = 0
  const $ = {
    env: { get: async (name: string) => (name === 'CLAUDE_CONFIG_DIR' ? 'C:/Users/me/settings' : undefined) },
    clock: { after: () => ({ cancel: () => undefined }) },
    state: {
      get: async ({ key }: { key: string }) => ({ value: held.get(key), version: held.has(key) ? 1 : 0 }),
      set: async ({ key }: { key: string }, value: unknown) => (held.set(key, value), { isSet: true, version: 1 }),
    },
    fs: {
      list: async (path: string) => {
        many += 1
        if (is.broken) throw new Error('fs.list failed: EACCES')
        return [...files].filter(([one]) => one.startsWith(path)).map(([one, { text, at }]) => ({ name: one.slice(path.length + 1), kind: 'file', size: text.length, mtimeMs: at, isLink: false }))
      },
      read: async (path: string) => files.get(path)?.text ?? '',
    },
  } as unknown as EngineInterface

  return { $, is, listed: () => many }
}
test('only what is worn or ticked is handed over, a folder that can not be read changes nothing, and one that is gone is back with its file', async () => {
  const MINE = 'C:\\Users\\me\\settings\\busy-clawd'
  const files: Files = new Map([
    [`${MINE}/costumes/one.json`, file({ name: 'One', hat: HAT })],
    [`${MINE}/costumes/other.json`, file({ name: 'Other', hat: HAT })],
    [`${MINE}/animations/nod.json`, file({ name: 'Nods', when: 'waiting', steps: [{ takes: 5, dip: 2 }] })],
  ])
  const { $, is } = folderOnly(files)
  const him = worn({ hat: 'own:one', clothes: 'own:not-here' })
  expect(await ownFolder($)).toBe(MINE)
  await lookAtOwn($)
  const { own: stamp, everyone } = await ownFor($, him, { 'idle/*': false, 'idle/around': true })
  expect([typeof stamp, everyone]).toEqual(['string', worn({ hat: 'own:one' })])
  expect(handOver({ own: stamp })).toEqual({ own: stamp, parcel: { costumes: { 'own:one': costume({ name: 'One', hat: HAT }) }, acts: {} } } as never)
  expect([handOver({ look: true }), handOver('x'), handOver(null)]).toEqual([undefined, undefined, undefined])
  const ticked = await ownFor($, him, {})
  expect([ticked.own === stamp, Object.keys(handOver({ own: '' })?.parcel?.acts ?? {})]).toEqual([false, ['own:nod']])
  is.broken = true
  await lookAtOwn($).catch(() => undefined)
  expect((await ownFor($, him, {})).own).toBe(ticked.own)
  is.broken = false
  const [path = '', one] = [...files][0] ?? []
  files.delete(path)
  await lookAtOwn($)
  expect((await ownFor($, him, {})).everyone).toEqual(NOBODY)
  if (one !== undefined) files.set(path, one)
  await lookAtOwn($)
  expect(await ownFor($, him, {})).toEqual({ everyone: worn({ hat: 'own:one' }), own: ticked.own })
  files.clear()
  await lookAtOwn($)
  expect(await ownFor($, NOBODY, {})).toEqual({ everyone: NOBODY })
  expect(ownHere().broken).toEqual([])
})
