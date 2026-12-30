import { expect } from 'claude-code/testing'

import { thrownFrom } from './mail'
import { test } from './patient'
import { PALE, paint } from './pixels'
import { computerAt, COMPUTERS, frame, HEIGHT, sunkAt } from './scenes'
import type { Part } from './scenes'

// In the app the line above the message box ends right over him, and he keeps clear of it at his desk.
const ALL = Array.from({ length: COMPUTERS }, (_, computer) => computer)
const LASTED = { act: 'command', t: 100 } as const
/** How far down from the top of his space that line reaches, as it was in the app. */
const LINE_ENDS = 5
const topOf = (parts: readonly Part[]): number => Math.min(...parts.map(([, y]) => y))
const lowOf = (parts: readonly Part[]): number => Math.max(...parts.map(([, y, , h]) => y + h))

test('at each of his computers his screen, his thought and the tallest hat stay under the end of the line above the message box', () => {
  const wrong: unknown[] = []
  for (const computer of ALL) {
    for (const hat of [undefined, 'top', 'wizard', 'cone']) {
      const outfit = hat === undefined ? {} : { hat }
      for (let t = 0; t < 120; t += 2) {
        const thinks = frame('think', t, computer, LASTED, undefined, 0, undefined, false, { beat: 0, outfit })
        const types = frame('command', t, computer, { act: 'command', t }, undefined, 0, undefined, false, { outfit })
        if (Math.min(topOf(thinks), topOf(types)) < LINE_ENDS) wrong.push([computer, hat, t])
      }
    }
  }
  expect(wrong).toEqual([])
})

test('he still sits on the message box there, with his keys in sight, and nothing is drawn below its edge', () => {
  for (const computer of ALL) {
    const parts = frame('think', 0, computer, LASTED, undefined, 0, undefined, false, { beat: 0 })
    // What he types on is as wide as this, or is the lid he sits behind.
    const keys = parts.filter(([, y, w, h, color]) => color === PALE && w >= 16 && y + h === HEIGHT)
    expect([computer, lowOf(parts), computer === 0 || keys.length > 0]).toEqual([computer, HEIGHT, true])
  }
})

test('in a terminal he sits as high as ever', () => {
  paint.isCoarse = true
  try {
    expect(ALL.map(sunkAt)).toEqual(ALL.map(() => 0))
    expect(ALL.map(computer => topOf(frame('command', 0, computer, { act: 'command', t: 0 })))).toEqual([12, 6, 4, 4, 2])
  } finally {
    paint.isCoarse = false
  }
  expect(ALL.map(sunkAt)).toEqual([0, 5, 2, 1, 5])
})

test('a clock, a mouse and what he let go of stand on the message box itself, however low his desk is', () => {
  const clock = { text: '20:38', gone: 0.5, up: 1 }
  const nap = (computer: number, more: object): Part[] => frame('nap', 60, computer, { act: 'zeds', t: 8 }, undefined, 0, undefined, false, more)
  const added = (parts: readonly Part[], bare: readonly Part[]): Part[] => {
    const left = bare.map(part => JSON.stringify(part))
    return parts.filter(part => {
      const at = left.indexOf(JSON.stringify(part))
      if (at !== -1) left.splice(at, 1)
      return at === -1
    })
  }
  /** How high something is that lies there. */
  const tallOf = (parts: readonly Part[]): number => lowOf(parts) - topOf(parts)
  const lying = (computer: number): Part[] => added(nap(computer, { outfit: { accessory: 'teddy' } }), nap(computer, {}))
  for (const computer of ALL) {
    const ticks = added(nap(computer, { clock }), nap(computer, {}))
    // It is 12 high, with two small bells on top of that.
    expect([computer, topOf(ticks), lowOf(ticks)]).toEqual([computer, HEIGHT - 13, HEIGHT])
    // His bear lies there on its side, all of it.
    expect([computer, lowOf(lying(computer)), tallOf(lying(computer))]).toEqual([computer, HEIGHT, tallOf(lying(0))])
    if (computer === 1) continue
    // The two rows of what his mouse lies on.
    const mat = frame('mouse', 0, computer, { act: 'mouse', t: 0, way: 1 }, undefined, 0, undefined, false, { mouse: 1 }).filter(([, y, w, h]) => y === HEIGHT - 2 && h === 2 && w >= 18 && w <= 20)
    expect([computer, mat.length > 0]).toEqual([computer, true])
  }
})

test('as he gets up at once his desk goes down from where it was, and he comes off it from there', () => {
  for (const computer of ALL) {
    const before = frame('command', 60, computer, { act: 'command', t: 60 }, undefined, 0, undefined, false, { beat: 0, isResting: true })
    const up = (t: number): Part[] => frame('idle', 0, computer, undefined, undefined, 0, undefined, false, { arriving: { which: -1, t, up: { down: 0, desk: { computer, beat: 0, shown: { act: 'command', t: 60 } } } } })
    const tops = [0, 2, 4, 6, 8].map(t => topOf(up(t)))
    expect([computer, tops[0]]).toEqual([computer, topOf(before)])
    expect([computer, tops]).toEqual([computer, [...tops].sort((one, other) => one - other)])
  }
})

test('a plane leaves his hand where that is at a desk that is lower', () => {
  for (const computer of ALL) {
    const { place } = computerAt(computer)
    const [x, y] = thrownFrom(place, false)
    expect([computer, thrownFrom(place, false, sunkAt(computer))]).toEqual([computer, [x, y + sunkAt(computer)]])
  }
})
