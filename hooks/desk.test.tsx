import { expect } from 'claude-code/testing'

import { thrownFrom } from './mail'
import { test } from './patient'
import { CLAY, CLEAR, GRAY, HAND, INK, PALE, paint } from './pixels'
import { computerAt, COMPUTERS, frame, HEIGHT, placeAt, sunkAt } from './scenes'
import type { Part } from './scenes'
import { SILLIES } from './thoughts'
import { THERE_IS } from './wardrobe'

// In the app the line above the message box ends right over him, and he keeps clear of it at his desk.
const ALL = Array.from({ length: COMPUTERS }, (_, computer) => computer)
const LASTED = { act: 'command', t: 100 } as const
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
        if (Math.min(topOf(thinks), topOf(types)) < CLEAR) wrong.push([computer, hat, t])
      }
    }
  }
  expect(wrong).toEqual([])
})

/** Him thinking at his desk, or on his feet if there is no computer, wearing something, and doing something silly `t` into it. */
const thinking = (computer: number | undefined, { hat, silly, t = 0 }: { hat?: string; silly?: number; t?: number } = {}): Part[] =>
  frame(computer === undefined ? 'ponder' : 'think', 20 + Math.floor(t), computer ?? 0, LASTED, undefined, 0, undefined, false, { beat: 0, outfit: hat === undefined ? {} : { hat }, ...(silly === undefined ? {} : { silly: { which: silly, t, into: 1 } }) })
/** His thought without its two small ones: the cloud and the dots in it. */
const isCloud = ([, , w, h, color]: Part): boolean => (color === PALE && h >= 4 && (w === 24 || w === 20)) || (color === INK && w === 3 && h === 3)

test('his thought comes no higher than the screen beside him, whatever he wears and whatever he does in it, and on his feet it is clear of that line as well', () => {
  const wrong: unknown[] = []
  for (const computer of [...ALL, undefined]) {
    const top = computer === undefined ? CLEAR : topOf(frame('command', 0, computer, LASTED))
    expect([computer, top]).toEqual([computer, computer === 0 ? 12 : CLEAR])
    for (const hat of [undefined, ...THERE_IS.hat]) if (topOf(thinking(computer, { hat })) < top) wrong.push([computer, hat])
    for (const [silly, { isAtDesk, lasts }] of SILLIES.entries()) {
      if (isAtDesk === true && computer === undefined) continue
      for (const [hat, by] of [[undefined, 1 / 3], ['wizard', 1]] as const) for (let t = 0; t < lasts; t += by) if (topOf(thinking(computer, { hat, silly, t })) < top) wrong.push([computer, hat, silly, t])
    }
  }
  expect(wrong).toEqual([])
})

test('a tall hat never moves his thought to the side: that is in front of its tip, with its dots in sight', () => {
  for (const computer of [...ALL, undefined]) {
    const bare = thinking(computer).filter(isCloud)
    expect([computer, bare.length]).toEqual([computer, 5])
    const [left, top, low] = [Math.min(...bare.map(([x]) => x)), topOf(bare), lowOf(bare)]
    for (const hat of THERE_IS.hat) {
      const parts = thinking(computer, { hat }).map(part => ({ part, isOfIt: bare.some(one => String(one) === String(part)) }))
      const at = parts.findIndex(({ isOfIt }) => isOfIt)
      expect([computer, hat, parts.filter(({ isOfIt }) => isOfIt).length]).toEqual([computer, hat, 5])
      // Nothing of the hat is in front of it.
      const inFront = parts.slice(at).filter(({ part: [x, y, w, h], isOfIt }) => !isOfIt && x < left + 24 && x + w > left && y < low && y + h > top)
      expect([computer, hat, inFront]).toEqual([computer, hat, []])
    }
  }
})

test('all that he works at is there: rows of keys with an edge under them, a foot and a neck under each monitor, and nothing at all under a mirrored screen', () => {
  for (const computer of ALL) {
    const parts = thinking(computer)
    expect([computer, lowOf(parts)]).toEqual([computer, HEIGHT])
    const { glass: [x, y, w, h] } = placeAt(computer)
    const [left, low] = [x + 12, y + h + sunkAt(computer)]
    /** What stands on the message box, by its color, from the left. */
    const onBox = (ink: string, wide: number): Part[] => parts.filter(([, y, w, h, color]) => color === ink && w >= wide && y + h === HEIGHT)
    if (computer === 1 || computer === 2 || computer === 3) {
      const [foot] = onBox(PALE, 20).filter(([x]) => x > left)
      const neck = parts.find(([a, b, c, d, color]) => color === GRAY && c === 6 && a > left && b < (foot?.[1] ?? 0) && b + d >= (foot?.[1] ?? 0))
      const frames = parts.filter(([a, , c, , color]) => color === GRAY && a < left && a + c > left + w)
      // There are some rows of the neck between the two.
      expect([computer, foot?.[3], neck !== undefined, (foot?.[1] ?? 0) - lowOf(frames) >= 2]).toEqual([computer, computer === 1 ? 3 : 4, true, true])
    }
    if (computer === 1 || computer === 2) {
      const [edge] = onBox(GRAY, 39)
      const keys = parts.find(([a, , c, , color]) => color === PALE && a === edge?.[0] && c === edge[2])
      expect([computer, keys?.[3], (keys?.[1] ?? 0) + 4]).toEqual([computer, 4, edge?.[1]])
    }
    if (computer === 4) {
      expect(onBox(GRAY, 40).map(([, , , h]) => h)).toEqual([3])
      // His hands lie on that beside the lid, whole.
      expect(parts.filter(([, , , , color]) => color === HAND).map(([, y, w, h]) => [y + h, w, h])).toEqual([[HEIGHT - 3, 4, 4], [HEIGHT - 3, 4, 4]])
      expect(parts.filter(([a, b]) => a >= left && b >= low + 2)).toEqual([])
    }
  }
})

test('as he holds the pointer behind his laptop his hand is still at the end of his arm', () => {
  for (const way of [1, 2]) {
    const parts = frame('mouse', 0, 4, { act: 'mouse', t: 0, way }, undefined, 0, undefined, false, { beat: 0, mouse: 2 })
    const [, arm] = parts.filter(([, , w, h, color]) => color === CLAY && w === 5 && h === 4)
    const [, hand] = parts.filter(([, , w, , color]) => color === HAND && w === 4)
    expect([way, hand?.[0] === (arm?.[0] ?? 0) + 4, Math.abs((hand?.[1] ?? 0) - (arm?.[1] ?? 0)) <= 3]).toEqual([way, true, true])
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
  expect(ALL.map(sunkAt)).toEqual([0, 2, 1, 0, 3])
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
