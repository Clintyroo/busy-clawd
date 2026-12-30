import { expect } from 'claude-code/testing'

import type { Act } from './format'
import { actFrom, isOwn } from './format'
import { IDLE, IDLES } from './idles'
import { actOf, AT_FIRST, hear } from './mind'
import type { Mind } from './mind'
import type { News } from './news'
import { OURS } from './ours'
import { test } from './patient'
import { CLAY } from './pixels'
import { isOurs, KIND_OF, teach } from './puppet'
import { SHELVES, viewOf } from './reels'
import { isTicked, tick as flip } from './repertoire'
import { frame } from './scenes'
import { isSillyTicked, SILLIES, SILLY, sillyAt, sillyFor } from './thoughts'

// The animations that come with this copy of him, from the files in `animations/`, and the kind of file that is for thinking.

/** Each with its file as it is read: he reads it himself only when he first does it. */
const ALL = Object.entries(OURS).map(([name, one]) => ({ id: `ours:${name}`, ...one, act: JSON.parse(one.text) as Act }))
/** A file for thinking, as somebody would write it. */
const WRITTEN = {
  name: 'Tosses a ball in thought',
  when: 'thinking',
  words: ['Onioning', 'Sautéing'],
  things: { ball: { picture: ['rrr', 'rrr', 'rrr'] } },
  steps: [
    { takes: 6, arms: [2, 2], eyes: [2, -1], move: { ball: [25, 14] } },
    { takes: 7, eyes: [-2, -2], arms: [3, 1], move: { ball: [-4, 14, 14] } },
    { takes: 5, look: 'happy', eyes: [0, 0], arms: [0, 7], move: { ball: 'away' } },
  ],
}
const read = (written: object): Act => {
  const found = actFrom(JSON.stringify(written))
  if ('wrong' in found) throw new Error(found.wrong)

  return found.is
}
const THINKS = read(WRITTEN)
/** With a file that somebody made themselves, and without it again afterwards whatever happens. */
const withOwn = (acts: Readonly<Record<string, Act>>, body: () => void): void => {
  teach(acts)
  try {
    body()
  } finally {
    teach({})
  }
}

// This one comes first: it is about the first time he does one of them, and every test file has him to itself from the start.
test('the file of one is not read before he first does it, and then only that once', () => {
  const which = IDLES.findIndex(({ id }) => id === 'ours:zigzagging')
  const packed = OURS.zigzagging as { text: string }
  const { text } = packed
  const isDrawn = (): boolean => frame('idle', 0, 0, undefined, undefined, 0, { which, t: 0 }).length > 0
  const fails = (): boolean => {
    try {
      IDLES[which]?.draw(0, 0)

      return false
    } catch {
      return true
    }
  }
  // Had he read it as he loaded, what is put in its place here would be nothing to him.
  packed.text = 'no file at all'
  try {
    expect(fails()).toBe(true)
    packed.text = text
    expect(isDrawn()).toBe(true)
    packed.text = 'no file at all'
    expect(isDrawn()).toBe(true)
  } finally {
    packed.text = text
  }
})

test('what is written beside each as it is packed is what he works out from its file: its name, when it is for and how long it is', () => {
  for (const { id, name, when, words, lasts, still, act } of ALL) {
    withOwn({ 'own:same': act }, () => {
      const made = KIND_OF[when].turns.at(-1)
      expect([id, name, when, words ?? [], lasts]).toEqual([id, act.name, act.when, act.words ?? [], made?.lasts])
      // The moment the wardrobe shows is his own as well, but for the few in which he is hidden then: those have another one of theirs.
      expect([id, still === made?.still || (still >= 0 && still < lasts)]).toEqual([id, true])
    })
  }
})

test('each animation that comes with him is one his own checker takes, and no two of all he can do have the same name', () => {
  expect(ALL.length >= 100).toBe(true)
  // That each is right is seen to as they are packed: `tools/bundle.mjs` puts none in that his checker refuses.
  for (const { id, act } of ALL) expect([id, act.name.length > 0 && act.name.length <= 28, act.steps.length > 0]).toEqual([id, true, true])
  expect(new Set(IDLES.map(({ name }) => name)).size).toBe(IDLES.length)
  expect(new Set(IDLES.map(({ id }) => id)).size).toBe(IDLES.length)
})

test('they take their turns as they come, after what he always could, and are nobody’s own', () => {
  const first = IDLES.findIndex(({ id }) => isOurs(id))
  expect(IDLES.slice(first).map(({ id }) => id)).toEqual(ALL.flatMap(({ id, act }) => (act.when === 'waiting' ? [id] : [])))
  expect(IDLES.slice(0, first).some(({ id }) => isOurs(id) || isOwn(id))).toBe(false)
  for (const one of IDLES.slice(first)) expect([one.id, isTicked(IDLE, one, {}), isOwn(one.id)]).toEqual([one.id, true, false])
})

/** Where one of them is among all he does while he waits, and the number it has as a thought: below 0, counted down from -1. */
const placeOf = (id: string): number => IDLES.findIndex(one => one.id === id)
test('on his feet and at his desk he does the one that goes with the working word, as a thought, and it is in no list but where he waits', () => {
  expect(SILLIES.some(({ id }) => isOurs(id))).toBe(false)
  for (const { id, word } of ALL) {
    if (word === undefined) continue
    const which = -1 - placeOf(id)
    for (const act of ['ponder', 'think'] as const) for (const said of [word, word.toLowerCase(), word.toUpperCase()]) expect([act, said, sillyFor(act, said, {})]).toEqual([act, said, which])
    expect([id, sillyAt(which)?.id, sillyAt(which)?.lasts, sillyAt(which)?.plays !== undefined, isSillyTicked(which, {})]).toEqual([id, id, IDLES[placeOf(id)]?.lasts, true, true])
  }
  // His own still go with their words where he can do them, and without a word it is only ever one of his own.
  expect(SILLIES[sillyFor('think', 'Smooshing', {}) ?? -1]?.id).toBe('bonk')
  for (const act of ['ponder', 'think'] as const) for (const word of [undefined, '', 'Thinking', 'Working', 'Smooshing']) for (let i = 0; i < 100; i++) expect([act, word, (sillyFor(act, word, {}) ?? 0) >= 0]).toEqual([act, word, true])
  // What he always could while he waits goes with no word, and is no thought.
  expect([sillyAt(-1), isSillyTicked(-1, {}), sillyAt(-1 - IDLES.length), sillyAt(undefined)]).toEqual([undefined, false, undefined, undefined])
})

test('Moonwalking is the moonwalk he always could do, on the spot and in thought', () => {
  const which = -1 - placeOf('moonwalk')
  expect([placeOf('moonwalk') >= 0, isOurs('moonwalk'), sillyFor('ponder', 'Moonwalking', {}), sillyAt(which)?.id, sillyAt(which)?.plays !== undefined, isSillyTicked(which, {})]).toEqual([true, false, which, 'moonwalk', true, true])
  expect(sillyFor('think', 'Moonwalking', {})).toBe(which)
  const moonwalk = sillyAt(which)
  const plain = frame('ponder', 0, 0).length
  const drawn = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => frame('ponder', 0, 0, undefined, undefined, 0, undefined, false, { silly: { which, t: ((moonwalk?.lasts ?? 0) * i) / 8, into: 1 } }).length)
  expect([drawn.every(parts => parts > 0), drawn.some(parts => parts !== plain)]).toEqual([true, true])
})

test('thinking at his desk he is told the one that goes with the word there is then, whether it came before he sat down or comes after', () => {
  const told = (mind: Mind, ...all: News[]): Mind => all.reduce((now, news) => hear(now, news, { chosen: {}, dials: { silly: 1 }, random: () => 0.5 }), mind)
  const begun = told(AT_FIRST, { is: 'asked', by: 'person', over: [], isOngoing: false, isMeanwhile: false }, { is: 'begins', at: undefined }, { is: 'word', word: 'Baking' }, { is: 'asks' }, { is: 'thinks' })
  expect([actOf(begun), begun.silly]).toEqual(['ponder', -1 - placeOf('ours:baking')])
  const works = told(begun, { is: 'tool', id: '1', act: 'command' })
  expect([actOf(works), works.silly]).toEqual(['command', undefined])
  const again = told(works, { is: 'answered' }, { is: 'toolOver', id: '1' }, { is: 'asks' }, { is: 'thinks' })
  expect([actOf(again), again.silly]).toEqual(['think', -1 - placeOf('ours:baking')])
  expect(told(again, { is: 'word', word: 'Moonwalking' }).silly).toBe(-1 - placeOf('moonwalk'))
  expect((told(again, { is: 'word', word: 'Working' }).silly ?? -1) >= 0).toBe(true)
})

test('one that is unticked where he waits he does not do in thought either', () => {
  const baking = IDLES[placeOf('ours:baking')]
  if (baking === undefined) throw new Error('there is no baking')
  const without = flip(IDLE, baking, {})
  expect([isTicked(IDLE, baking, without), isSillyTicked(-1 - placeOf('ours:baking'), without)]).toEqual([false, false])
  for (const act of ['ponder', 'think'] as const) {
    for (let i = 0; i < 100; i++) expect((sillyFor(act, 'Baking', without) ?? 0) >= 0).toBe(true)
    expect(sillyFor(act, 'Frosting', without)).toBe(-1 - placeOf('ours:frosting'))
  }
})

test('each of them can be drawn from its first moment to its last, waiting and thinking', () => {
  IDLES.forEach((one, which) => {
    if (!isOurs(one.id)) return
    for (let i = 0; i <= 8; i++) expect(frame('idle', 0, 0, undefined, undefined, 0, { which, t: (one.lasts * i) / 8 }).length > 0).toBe(true)
  })
  IDLES.forEach((one, place) => {
    if (!isOurs(one.id)) return
    const drawn = (into: number, i: number): number => frame('ponder', 0, 0, undefined, undefined, 0, undefined, false, { silly: { which: -1 - place, t: (one.lasts * i) / 8, into } }).length
    for (let i = 0; i <= 8; i++) expect([one.id, drawn(1, i) > 0, drawn(0.3, i) > 0]).toEqual([one.id, true, true])
  })
})

test('in the window each stands still at a moment at which he is to be seen, and nothing of it is ever cut off there', () => {
  const shelf = SHELVES.find(({ kind }) => kind.id === 'idle')
  if (shelf === undefined) throw new Error('there is no such shelf')
  IDLES.forEach((one, which) => {
    if (!isOurs(one.id)) return
    const [left, top, wide, high] = viewOf(shelf, which)
    const { moments, still } = shelf.reel(which)
    const cut = moments.filter(t => shelf.draw(which, t).some(([x, y, w, h]) => x < left || y < top || x + w > left + wide || y + h > top + high))
    // How much of him is not behind something then, in half pixels: all of him is 1,500 or so.
    const dots = Array<string>(wide * high * 4).fill('')
    for (const [x, y, w, h, color] of shelf.draw(which, still)) {
      for (let j = Math.max(0, (y - top) * 2); j < Math.min(high, y - top + h) * 2; j++) dots.fill(color, j * wide * 2 + Math.max(0, (x - left) * 2), j * wide * 2 + Math.min(wide, x - left + w) * 2)
    }
    expect([one.id, cut, dots.filter(color => color === CLAY).length > 600]).toEqual([one.id, [], true])
  })
})

test('what somebody made themselves comes after them and leaves them where they were', () => {
  const places = IDLES.map(({ id }) => id)
  const thoughts = SILLIES.map(({ id }) => id)
  const baking = sillyFor('ponder', 'Baking', {})
  withOwn({ 'own:mine': ALL.find(({ id }) => id === 'ours:baking')?.act as Act, 'own:thinks': THINKS }, () => {
    expect(IDLES.map(({ id }) => id)).toEqual([...places, 'own:mine'])
    expect(SILLIES.map(({ id }) => id)).toEqual([...thoughts, 'own:thinks'])
    // The word still means the one that came with him, by the same number, and their own copy of it goes with no word.
    expect([sillyFor('ponder', 'Baking', {}), sillyAt(baking)?.id, sillyAt(-IDLES.length)]).toEqual([baking, 'ours:baking', undefined])
  })
  expect([IDLES.map(({ id }) => id), SILLIES.map(({ id }) => id)]).toEqual([places, thoughts])
})

test('a file may be for thinking and name its working words, each a single word', () => {
  expect([THINKS.when, THINKS.words]).toEqual(['thinking', ['Onioning', 'Sautéing']])
  expect(read({ ...WRITTEN, when: 'waiting', words: undefined }).words).toBe(undefined)
  for (const words of [['two words'], 'Onioning', ['x'], [7], Array.from({ length: 21 }, () => 'Onioning')]) expect([words, 'wrong' in actFrom(JSON.stringify({ ...WRITTEN, words }))]).toEqual([words, true])
  // For a word that one of his own goes with, his own is done: it is before theirs in the list. Theirs is for a word of its own.
  withOwn({ 'own:thinks': { ...THINKS, words: ['Zzzing'] } }, () => {
    const theirs = SILLIES.find(({ id }) => id === 'own:thinks')
    expect([theirs?.plays !== undefined, theirs?.isAtDesk]).toEqual([true, undefined])
    for (const act of ['ponder', 'think'] as const) expect(SILLIES[sillyFor(act, 'zzzing', {}) ?? -1]?.id).toBe('own:thinks')
    // He gets up from his desk for it with its word only.
    for (const word of [undefined, 'Working']) for (let i = 0; i < 50; i++) expect(SILLIES[sillyFor('think', word, {}) ?? -1]?.id).not.toBe('own:thinks')
    expect(isTicked(SILLY, theirs as never, {})).toBe(true)
  })
})
