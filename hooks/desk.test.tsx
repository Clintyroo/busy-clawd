import { expect } from 'claude-code/testing'

import { signal } from './cases'
import { thrownFrom } from './mail'
import { test } from './patient'
import { CLAY, CLEAR, drawnBy, GRAY, HAND, INK, lineAt, PALE, paint } from './pixels'
import { computerAt, COMPUTERS, frame, HEIGHT, placeAt, sunkAt } from './scenes'
import type { Part } from './scenes'
import { SILLIES } from './thoughts'
import { padlock } from './trials'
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

// ---- As large as somebody has him ----

/** The sizes he has, and the highest row that is free at each: that line stays as it is, so in his own pixels it comes further down. */
const FREE = [[0.75, 8], [1, 8], [1.25, 16], [1.5, 22]] as const
const LARGER = [1.25, 1.5] as const
/** Draws him at a size, and has him as he comes again after that. */
const at = <T,>(size: number, draw: () => T): T => {
  paint.line = lineAt(size)
  try {
    return draw()
  } finally {
    paint.line = CLEAR
  }
}

test('the larger he is, the further down in his drawing the line above the message box ends, and smaller he is no higher', () => {
  expect(FREE.map(([size]) => [size, lineAt(size)])).toEqual(FREE.map(([size, row]) => [size, row]))
  // It ends 40 of his pixels above the message box as he comes, and that is as many fewer as he is larger.
  for (const [size] of FREE) expect([size, (HEIGHT - lineAt(size)) * size <= HEIGHT - CLEAR]).toEqual([size, true])
})

test('a quarter larger and at one and a half his screen, whatever he does at it, and every thought of his stay under that line', () => {
  const wrong: unknown[] = []
  for (const size of LARGER) {
    const line = lineAt(size)
    at(size, () => {
      for (const computer of ALL) {
        // What there is on it at his desk begins right at that line.
        expect([size, computer, topOf(frame('command', 0, computer, LASTED))]).toEqual([size, computer, line])
        for (const act of ['command', 'reply', 'code', 'read', 'web', 'team', 'stuck', 'mouse'] as const) for (let t = 0; t < 72; t += 1.5) if (topOf(frame(act, t, computer, { act, t })) < line) wrong.push([size, computer, act, t])
        for (const way of [1, 2]) for (let t = 0; t < 72; t += 1.5) if (topOf(frame('mouse', t, computer, { act: 'mouse', t, way }, undefined, 0, undefined, false, { mouse: way })) < line) wrong.push([size, computer, 'mouse', way, t])
      }
      for (const computer of [...ALL, undefined]) {
        for (const aloft of [0.2, 0.4, 0.6, 0.8, 1]) if (topOf(frame(computer === undefined ? 'ponder' : 'think', 20, computer ?? 0, LASTED, undefined, 0, undefined, false, { beat: 0, aloft })) < line) wrong.push([size, computer, 'aloft', aloft])
        // The tip of a tall hat is behind his thought, and doesn't come out over it.
        for (const hat of [undefined, ...THERE_IS.hat]) if (topOf(thinking(computer, { hat })) < line) wrong.push([size, computer, hat])
        for (const [silly, { isAtDesk, lasts }] of SILLIES.entries()) {
          if (isAtDesk === true && computer === undefined) continue
          for (let t = 0; t < lasts; t += 0.5) if (topOf(thinking(computer, { silly, t })) < line) wrong.push([size, computer, silly, t])
        }
      }
    })
  }
  expect(wrong).toEqual([])
})

test('as large as that his thought is still whole, and hangs over him where it always does', () => {
  const middle = (parts: readonly Part[]): number => {
    const cloud = parts.filter(isCloud)
    return (Math.min(...cloud.map(([x]) => x)) + Math.max(...cloud.map(([x, , w]) => x + w))) / 2
  }
  for (const computer of [...ALL, undefined]) {
    const usual = thinking(computer)
    for (const size of LARGER) for (const hat of [undefined, 'top', 'wizard']) {
      const parts = at(size, () => thinking(computer, { hat }))
      const cloud = parts.filter(isCloud)
      expect([size, computer, hat, middle(parts), cloud.length]).toEqual([size, computer, hat, middle(usual), 5])
      // At least four rows of it, with the dots inside.
      const [bubble, dots] = [cloud.filter(([, , , , color]) => color === PALE), cloud.filter(([, , , , color]) => color === INK)]
      expect([size, computer, hat, topOf(dots) > topOf(bubble), lowOf(dots) < lowOf(bubble)]).toEqual([size, computer, hat, true, true])
      // It is over his face, and not in front of it.
      const eyes = parts.filter(([, , w, h, color]) => color === INK && w === 2 && h === 4)
      expect([size, computer, hat, eyes.length >= 2, lowOf(bubble) < topOf(eyes)]).toEqual([size, computer, hat, true, true])
    }
  }
})

test('as large as that there is still a monitor with a foot and a neck, and whole rows of keys', () => {
  for (const size of LARGER) for (const computer of ALL) {
    const { parts, glass: [x, y, w, h], sunk } = at(size, () => ({ parts: thinking(computer), glass: placeAt(computer).glass, sunk: sunkAt(computer) }))
    const low = y + h + sunk
    expect([size, computer, lowOf(parts), h >= 15, low <= 43 || computer === 4]).toEqual([size, computer, HEIGHT, true, true])
    // Where `placeAt` has the glass there is one, with its frame around it.
    expect([size, computer, parts.some(([a, b, c, d, color]) => color === GRAY && a < x + 12 && a + c > x + 12 + w && b < y + sunk && b + d > low)]).toEqual([size, computer, true])
    if (computer === 1 || computer === 2 || computer === 3) {
      const foot = parts.find(([a, b, c, d, color]) => color === PALE && c >= 20 && a > x + 12 && b + d === HEIGHT)
      const neck = parts.some(([, b, c, d, color]) => color === GRAY && c === 6 && b <= low + 4 && b + d >= (foot?.[1] ?? HEIGHT))
      expect([size, computer, foot?.[3], neck]).toEqual([size, computer, computer === 1 ? 3 : 4, true])
    }
    // Two rows of keys at least, and on the wide ones the edge under them.
    if (computer < 4) {
      const edge = parts.find(([, b, c, d, color]) => color === GRAY && c >= 39 && b >= 44 && b + d === HEIGHT)
      const keys = parts.find(([, b, c, d, color]) => color === PALE && c >= 16 && c !== 20 && c !== 22 && b >= 40 && d >= 3)
      expect([size, computer, (edge?.[1] ?? HEIGHT) - (keys?.[1] ?? HEIGHT) >= 2, edge !== undefined || computer === 3]).toEqual([size, computer, true, true])
    }
  }
})

test('a low screen has room for all of a padlock, of a signal and of the pointer in his hand, and a letter that goes through it is under that line', () => {
  const wrong: unknown[] = []
  for (const size of LARGER) at(size, () => {
    for (const computer of ALL) {
      const { glass: [x, y, w, h] } = placeAt(computer)
      for (const [name, draw, moments] of [['padlock', padlock, [0, 13, 14, 50, 1000, 1001, 1002, 1008]], ['signal', signal, [0, 5, 15, 25, 1_000_020]]] as const) for (const t of moments) {
        const parts = drawnBy(() => draw(x, y, w, h, t))
        if (parts.length < 6 || parts.some(([a, b, c, d]) => a < x || b < y || a + c > x + w || b + d > y + h)) wrong.push([size, computer, name, t])
      }
      for (const way of ['jelly', 'walk']) for (const isGetting of [false, true]) for (let t = 0; t < 40; t += 0.5) {
        const parts = frame('command', 60, computer, { act: 'command', t: 60 }, undefined, 0, undefined, false, { beat: 0, show: { way, isGetting, t, over: 1, line: 0, age: t } })
        if (topOf(parts) < lineAt(size)) wrong.push([size, computer, way, isGetting, t])
      }
      // It has 16 rows, and no more than its tail is behind the message box.
      const pointer = frame('mouse', 0, computer, { act: 'mouse', t: 0, way: 2 }, undefined, 0, undefined, false, { beat: 0, mouse: 2 }).filter(([, , c, d, color]) => color === INK && d === 1 && c <= 10)
      if (new Set(pointer.map(([, b]) => b)).size < 11) wrong.push([size, computer, 'pointer', pointer])
    }
  })
  expect(wrong).toEqual([])
})

test('as large as that the letters over him as he sleeps are gone before they get to that line, and beside him all the way', () => {
  for (const size of LARGER) {
    const tops = Array.from({ length: 240 }, (_, i) => topOf(at(size, () => frame('sleep', 60 + i / 2, 0))))
    expect([size, Math.min(...tops) >= lineAt(size)]).toEqual([size, true])
    // They do go up there.
    expect([size, Math.min(...tops) <= lineAt(size) + 1]).toEqual([size, true])
  }
})

test('as large as that he presses his laptop together under that line: he hops, comes down flat, and springs back', () => {
  for (const size of LARGER) {
    const press = (p: number, more: object = {}): Part[] => at(size, () => frame('compact', p, 0, undefined, undefined, 0, undefined, false, { press: { n: 0, p, up: 1, sat: 1, ...more } }))
    const over: unknown[] = []
    for (let p = 0; p < 45; p += 0.25) if (topOf(press(p)) < lineAt(size)) over.push(p)
    for (const up of [0, 0.25, 0.5, 0.75, 1]) for (const sat of [0, 0.3, 0.6, 1]) for (const isLeaving of [false, true]) if (topOf(press(0, { up, sat, isLeaving })) < lineAt(size)) over.push([up, sat, isLeaving])
    expect([size, over]).toEqual([size, []])
    /** How far down his toes are, which hang over the edge of it, and how wide its keys are. */
    const toes = (p: number): number => lowOf(press(p).filter(([, , w, , color]) => color === HAND && w === 5))
    const wide = (p: number): number => Math.max(...press(p).filter(([, , , , color]) => color === PALE).map(([, , w]) => w))
    expect([size, toes(5) < toes(0), toes(0) < toes(12), toes(30) < toes(12)]).toEqual([size, true, true, true])
    expect([size, wide(12) > wide(0), wide(30) < wide(12)]).toEqual([size, true, true])
  }
})

test('nothing of that is for a terminal, where he has only the one size', () => {
  for (const isCoarsest of [false, true]) {
    Object.assign(paint, { isCoarse: true, isCoarsest })
    try {
      for (const computer of ALL) for (const scene of ['think', 'command', 'sleep', 'compact'] as const) for (const t of [5, 40]) {
        const draw = (): string => JSON.stringify(frame(scene, t, computer, { act: 'command', t }, undefined, 0, undefined, false, { beat: 0 }))
        expect([scene, computer, at(1.5, draw) === draw()]).toEqual([scene, computer, true])
      }
    } finally {
      Object.assign(paint, { isCoarse: false, isCoarsest: false })
    }
  }
})
