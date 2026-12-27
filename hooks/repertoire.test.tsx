import { expect, test } from 'claude-code/testing'

import { chosenFrom, isTicked, pick, tick, tickedOf, tickOnly } from './repertoire'
import type { Kind } from './repertoire'

const NAP: Kind = { id: 'spent', title: 'Out of usage', when: '', turns: [{ id: 'slump', name: 'Slump' }, { id: 'nightcap', name: 'Nightcap' }, { id: 'bar', name: 'Bar', isExtra: true }] }
const IDLE: Kind = { id: 'idle', title: 'Waiting', when: '', mayBeNone: true, turns: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', share: 0.2 }] }
const [slump, nightcap, bar] = NAP.turns as [(typeof NAP.turns)[0], (typeof NAP.turns)[0], (typeof NAP.turns)[0]]

test('two that are ticked take turns, and an extra one waits to be ticked', () => {
  let last: string | undefined
  const seen = Array.from({ length: 20 }, () => (last = pick(NAP, {}, last)?.id))
  seen.forEach((id, i) => expect(id !== seen[i + 1]).toBe(true))
  expect(new Set(seen).has('bar')).toBe(false)
  expect(isTicked(NAP, bar, {})).toBe(false)
  expect(isTicked(NAP, bar, tick(NAP, bar, {}))).toBe(true)
})
test('only what differs is kept, and the last tick stays unless he may do nothing', () => {
  const one = tick(NAP, slump, {})
  expect(one).toEqual({ 'spent/slump': false })
  expect(tick(NAP, slump, one)).toEqual({})
  expect(tick(NAP, nightcap, one)).toEqual(one)
  const none = IDLE.turns.reduce((all, turn) => tick(IDLE, turn, all), {})
  expect(tickedOf(IDLE, none).length).toBe(0)
  expect(pick(IDLE, none)).toBe(undefined)
})
test('one can be all there is, every time', () => {
  const only = tickOnly(NAP, bar, {})
  expect(tickedOf(NAP, only).map(({ id }) => id)).toEqual(['bar'])
  expect(pick(NAP, only, 'bar')?.id).toBe('bar')
  expect(tickedOf(NAP, tickOnly(NAP, slump, only)).map(({ id }) => id)).toEqual(['slump'])
})
test('what he cannot do just now is left out, and shares count', () => {
  expect(pick(NAP, tickOnly(NAP, bar, {}), undefined, ({ id }) => id !== 'bar')?.id).toBe('slump')
  expect(pick(IDLE, {}, undefined, undefined, () => 0.5)?.id).toBe('a')
  expect(pick(IDLE, {}, undefined, undefined, () => 0.99)?.id).toBe('b')
})
test('rubbish that was kept is no choice', () => {
  expect(chosenFrom(null)).toEqual({})
  expect(chosenFrom([true])).toEqual({})
  expect(chosenFrom({ 'spent/bar': true, x: 'yes', 'later/thing': false })).toEqual({ 'spent/bar': true, 'later/thing': false })
})
