import { expect } from 'claude-code/testing'

import type { Act, Doing } from '../types'
import { test } from './patient'
import { PAPER } from './pixels'
import { filmFor } from './takes'

// VS Code's chat panel, where he is filmed: that a film shows what he does, goes on where the last one ended, and stays small.

const IDLE: Doing = { act: 'idle', task: null, computer: 0, helpers: [], born: 0 }
const REPLY: Doing = { ...IDLE, act: 'reply', task: 'reply' }
const ACTS: Act[] = ['ponder', 'think', 'pause', 'done', 'command', 'reply', 'code', 'read', 'web', 'stuck', 'compact']
/** What an `Svg` takes. */
const LIMIT = 131_072
/** Where the strip goes, at each stop on its way. */
const stopsOf = (source: string): string[] => [...source.matchAll(/%\{(transform:translateY\(-?\d+px\))\}/g)].map(([, at = '']) => at)

/** Each test begins well after the last one was over. */
let now = 1e12
const later = (): number => (now += 1e9)

test('whatever he does can be filmed, moves, and is small enough to send, also with all his helpers', () => {
  const all: [Doing, number][] = [...ACTS.map((act): [Doing, number] => [{ ...IDLE, act }, 2]), [{ ...IDLE, act: 'team', helpers: [0, 1, 2, 3, 4], born: 5 }, 5]]
  for (const [doing, room] of all) {
    filmFor({ ...IDLE, room }, later())
    const { source, due } = filmFor({ ...doing, room }, now + 1000)
    // As he goes there everything is new, and still it has to be more than a glimpse.
    expect([doing.act, source.length < LIMIT, stopsOf(source).length > 3, due > 1500]).toEqual([doing.act, true, true, true])
  }
})

test('the film stays the same until he does something else or it is over, or it would begin again', () => {
  const at = later()
  const first = filmFor({ ...REPLY, room: 0 }, at)
  const same = filmFor({ ...REPLY, room: 0 }, at + 1000)
  expect([same.source === first.source, same.due]).toEqual([true, first.due - 1000])
  expect(filmFor({ ...REPLY, room: 0 }, at + first.due).source === first.source).toBe(false)
  expect(filmFor({ ...REPLY, act: 'command', room: 0 }, at + first.due + 100).source === first.source).toBe(false)
})

test('one take goes on from the last: he gets up from his desk after a while, and stays up', () => {
  let at = later()
  filmFor({ ...REPLY, room: 0 }, at)
  const seen: boolean[] = []
  for (const end = at + 420_000; at < end; ) {
    const { source, due } = filmFor({ ...REPLY, act: 'pause', room: 0 }, at)
    // The paper on his screen is only there while he sits at it.
    seen.push(source.includes(PAPER))
    at += due
  }
  expect([seen[0], seen.at(-1)]).toEqual([true, false])
  expect(seen.length > 5).toBe(true)
})

test('told something else in the middle of a take he goes on from where he is to be seen, not from where it ends', () => {
  const endsIn = (after: (due: number) => number): boolean => {
    const at = later()
    filmFor({ ...IDLE, room: 0 }, at)
    const { due } = filmFor({ ...REPLY, room: 0 }, at + 1000)
    return filmFor({ ...IDLE, room: 0 }, at + 1000 + after(due)).source.includes(PAPER)
  }
  // Still on his feet he has no screen to put away.
  expect([endsIn(() => 100), endsIn(due => due - 100)]).toEqual([false, true])
})

test('standing still he is a picture that does not play, until he moves again', () => {
  for (const moves of [false, true]) {
    let at = later()
    const seen: boolean[] = []
    for (const end = at + 60_000; at < end; ) {
      const { source, due } = filmFor({ ...IDLE, room: 0, moves }, at)
      seen.push(source.includes('animation'))
      at += due
    }
    expect([seen.includes(true), seen.includes(false)]).toEqual([true, true])
  }
})

test('a take plays once and stays as it ends, as the next one may be a little late', () => {
  filmFor({ ...IDLE, room: 0 }, later())
  const { source } = filmFor({ ...REPLY, room: 0 }, now + 1000)
  expect([/step-end both\}/.test(source), source.includes('infinite')]).toEqual([true, false])
  const stops = stopsOf(source)
  expect([source.includes(`100%{${stops.at(-1)}}`), stops.at(-1)]).toEqual([true, stops.at(-2)])
})

test('a clock that is set back does not leave him in the same take', () => {
  const at = later()
  const { source, due } = filmFor({ ...REPLY, room: 0 }, at)
  const next = filmFor({ ...REPLY, room: 0 }, at - 3_600_000)
  expect([next.source === source, next.due < 60_000, due < 60_000]).toEqual([false, true, true])
})

test('asked for less motion he holds still, unless it was picked that he always moves', () => {
  const at = later()
  expect(filmFor({ ...REPLY, room: 0 }, at).source).toContain('@media(prefers-reduced-motion:reduce){g{animation:none;')
  expect(filmFor({ ...REPLY, room: 0, moves: true }, at).source.includes('prefers-reduced-motion')).toBe(false)
})
