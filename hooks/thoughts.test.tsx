import type { On } from 'claude-code'
import { expect, mock } from 'claude-code/testing'

import type { Act, Dials, Doing } from '../types'
import { greet, press, step as answer, typing } from './clicks'
import { sillyChance } from './dials'
import { IDLES } from './idles'
import { begin, betweenOf, dropOf, hear, isMoving, move, stillOf, tick, timeOf } from './motion'
import type { Live } from './motion'
import { test } from './patient'
import { deliver } from './post'
import { isOurs } from './puppet'
import { COMPUTERS, frame, HEIGHT, PER_COLUMN, PER_ROW, WIDTH } from './scenes'
import type { Part } from './scenes'
import { crammed, maybeSilly, SILLIES, sillyAt, sillyFor, whereIs } from './thoughts'
import { THERE_IS } from './wardrobe'

// What he does now and then instead of only thinking: how each goes, when it comes, and that it never keeps him.

const at = (now: Partial<Doing> = {}): Doing => ({ act: 'think', task: 'reply', computer: 0, helpers: [], born: 9, ...now })
let ticks = 0
const step = (live: Live, isWatched = true, isStill = false): Part[] => {
  if (ticks++ % 3 === 0) tick(live, isWatched)
  deliver(live, 0, isStill)
  move(live, 0, isStill)
  answer(live, isStill)
  const helpers = typing(live)
  greet(live, isStill)

  return frame(live.scene, isStill ? 18 : timeOf(live), live.computer, live.shown, { helpers, room: 0 }, dropOf(live), undefined, false, isStill ? stillOf(live) : betweenOf(live))
}
const play = (live: Live, frames: number, see: (parts: Part[]) => void = () => undefined, isWatched = true): void => {
  for (let i = 0; i < frames; i++) see(step(live, isWatched))
}
/** Him in the middle of a think, and as calm as he can be. */
const thinker = (now: Partial<Doing>): Live => {
  const live = begin(at(now))
  // Long enough for him to be free to go, and not long enough for anything silly.
  play(live, 60)
  live.lids.next = 1e9
  return live
}
const isWell = (parts: readonly Part[]): boolean =>
  parts.length < 160 && parts.every(([x, y, w, h]) => x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= WIDTH && y + h <= HEIGHT && [x, y, w, h].every(n => Number.isInteger(n * 2)))
/** How many of his pixels differ between two pictures. */
const inks = new Map<string, number>()
const gridOf = (parts: readonly Part[]): Int16Array => {
  const grid = new Int16Array(WIDTH * HEIGHT)
  for (const [x, y, w, h, color] of parts) {
    const ink = inks.get(color) ?? inks.size + 1
    inks.set(color, ink)
    for (let j = Math.round(y); j < Math.min(HEIGHT, Math.round(y + h)); j++) grid.fill(ink, j * WIDTH + Math.max(0, Math.round(x)), j * WIDTH + Math.min(WIDTH, Math.round(x + w)))
  }
  return grid
}
const differ = (one: Int16Array, other: Int16Array): number => one.reduce((n, ink, i) => (ink === other[i] ? n : n + 1), 0)
/** Everywhere each of them can come up. */
const EVERYWHERE = SILLIES.flatMap(({ isAtDesk }, which) => [...Array.from({ length: COMPUTERS }, (_, computer) => ({ act: 'think' as Act, computer, silly: which })), ...(isAtDesk === true ? [] : [{ act: 'ponder' as Act, computer: 0, silly: which }])])
/** A head that comes down, a step to the side, a page of dots: he moves no more than that from one frame to the next. */
const A_LITTLE = 190

test('each is a few calm seconds long, starts from his plain thought and comes back to it', () => {
  expect([SILLIES.length >= 6, new Set(SILLIES.map(({ name }) => name)).size]).toEqual([true, SILLIES.length])
  for (const now of EVERYWHERE) {
    const { name, lasts } = SILLIES[now.silly] ?? { name: '', lasts: 0 }
    expect([name, lasts >= 40 && lasts <= 90]).toEqual([name, true])
    const live = thinker(now)
    const plain = gridOf(step(live))
    live.silly = { which: now.silly, t: 0 }
    let last = plain
    let most = 0
    let busiest = 0
    const isOff = (parts: readonly Part[]): boolean => {
      const [side = 0] = parts.findLast(([, , w, , color]) => w === 24 && color === '#d97757') ?? []
      return parts.some(([x, , w, h, color]) => color === '#1f1e1d' && w === 2 && h === 4 && x < side + 40 && (x < side + 1 || x + w > side + 23))
    }
    play(live, lasts * 3 + 3, parts => {
      if (!isWell(parts)) expect([name, now, live.silly?.t, parts.length]).toBe('inside, sharp and little enough to draw')
      // His eyes stay on his face.
      if (isOff(parts)) expect([name, now, live.silly?.t]).toBe('with both eyes on his face')
      const grid = gridOf(parts)
      most = Math.max(most, differ(last, grid))
      busiest = Math.max(busiest, differ(plain, grid))
      last = grid
    })
    // The bubble pops all at once, as they do.
    expect([name, now, most, most <= (name.includes('pops') ? 900 : A_LITTLE)]).toEqual([name, now, most, true])
    // There is something to see, and nothing is left of it but the dots, which come and go, and where he looks.
    expect([name, now, busiest > 60, live.silly, differ(plain, last) <= 9 * 3 + 32]).toEqual([name, now, true, undefined, true])
  }
})

test('with something else to do he puts it away within half a second, wherever he is in it, and without a jump', () => {
  for (const now of EVERYWHERE) {
    const lasts = SILLIES[now.silly]?.lasts ?? 0
    for (let t = 1; t < lasts; t += 3) {
      const live = thinker(now)
      live.silly = { which: now.silly, t }
      let last = gridOf(step(live))
      // A big bubble has far to go in that time, and it may just be popping.
      const isBig = SILLIES[now.silly]?.name.includes('pops') === true
      const isPopping = isBig && t > 38 && t < 48
      const next: Act = now.act === 'think' ? 'reply' : 'idle'
      hear(live, at({ ...now, act: next }))
      let took = 0
      play(live, 30, parts => {
        if (!isWell(parts)) expect([now, t]).toBe('inside and sharp')
        const grid = gridOf(parts)
        if (live.scene === now.act) {
          took += 1
          const by = differ(last, grid)
          if (by > (isPopping ? 900 : isBig ? 300 : 260)) expect([now, t, took, by]).toBe('no jump')
        }
        last = grid
      })
      expect([now, t, took <= 16, live.scene, live.silly]).toEqual([now, t, true, next, undefined])
    }
  }
})

test('the rain cloud is gray all over, also its two small ones beside a wide hat', () => {
  const rains = SILLIES.findIndex(({ name }) => name === 'Gets rained on')
  const PALE = '#c9d6ce'
  for (const hat of [undefined, ...THERE_IS.hat]) {
    for (let computer = 0; computer < COMPUTERS; computer++) {
      const parts = frame('think', 99, computer, undefined, { helpers: [], room: 0 }, 0, undefined, false, { silly: { which: rains, t: 40, into: 1 }, outfit: { ...(hat !== undefined && { hat }) } })
      const grid = gridOf(parts)
      const [side = 0, top = 0] = parts.findLast(([, , w, , color]) => w === 24 && color === '#d97757') ?? []
      const ink = inks.get(PALE)
      // Beside his head and over it, where nothing else is that color.
      const pale = Array.from({ length: top * 30 }, (_, i) => grid[Math.floor(i / 30) * WIDTH + side - 18 + (i % 30)]).filter(one => one === ink)
      // Some hats have a little of that color themselves.
      const own = frame('pause', 0, computer, undefined, { helpers: [], room: 0 }, 0, undefined, false, { isResting: true, beat: 0, outfit: { ...(hat !== undefined && { hat }) } })
      const has = gridOf(own)
      const its = Array.from({ length: top * 30 }, (_, i) => has[Math.floor(i / 30) * WIDTH + side - 18 + (i % 30)]).filter(one => one === ink)
      expect([hat, computer, pale.length <= its.length]).toEqual([hat, computer, true])
    }
  }
})

test('it only comes once he has thought for a few seconds, while somebody looks, if he is to, and again after a good while', () => {
  const when = (now: Partial<Doing>, isWatched = true): number[] => {
    const live = begin(at(now))
    const starts: number[] = []
    for (let i = 0, was = false; i < 1500; i++) {
      step(live, isWatched)
      const is = live.silly !== undefined
      if (is && !was) starts.push(Math.round(i / 3))
      was = is
    }
    return starts
  }
  for (const now of EVERYWHERE) {
    const [first = 0, second = 0] = when(now)
    expect([now, first >= 40 && first <= 45, second - first >= 200]).toEqual([now, true, true])
    // Never when nobody is there to see it, and not without being told to.
    expect(when(now, false)).toEqual([])
    expect(when({ act: now.act })).toEqual([])
  }
  // What takes a desk doesn't come up without one, nor something that another version knows.
  expect([when({ act: 'ponder', silly: 0 }), when({ silly: 99 }), when({ silly: -1 })]).toEqual([[], [], []])
  // Nor in a think that is soon over, or while he does anything else.
  const quick = begin(at({ silly: 2 }))
  for (let i = 0; i < 40; i++) {
    hear(quick, at({ act: i % 2 === 0 ? 'read' : 'think', silly: 2 }))
    play(quick, 60, () => expect(quick.silly).toBe(undefined))
  }
  for (const act of ['reply', 'pause', 'idle', 'team'] as const) expect(when({ act, silly: 1 })).toEqual([])
})

test('clicked in the middle of it, he puts it away and smiles, and nothing comes over his smile', () => {
  for (const now of EVERYWHERE.filter(({ computer }) => computer % 2 === 0)) {
    const live = thinker(now)
    live.silly = { which: now.silly, t: 20 }
    let parts = step(live)
    // Somewhere on him, wherever that is now.
    const [x = 0, y = 0, , h = 0] = parts.find(([, , w, , color]) => w === 24 && color === '#d97757') ?? []
    press(live, 0, { type: 'down', button: 'left', x: 0, y: 0, fine: { x: (x + 1) / PER_COLUMN, y: (y + h - 1) / PER_ROW } } as never, () => parts)
    live.untilSilly = Math.max(live.untilSilly, 0)
    let smiled = 0
    play(live, 90, drawn => {
      parts = drawn
      const isSmiling = drawn.filter(([, , w, tall, color]) => w === 2 && tall === 2 && color === '#1f1e1d').length >= 6
      smiled += Number(isSmiling)
      if (isSmiling) expect(live.silly).toBe(undefined)
    })
    expect([now, smiled > 15]).toEqual([now, true])
  }
})

test('a message, something else to wear, and motion turned down in the middle of it all just end it', () => {
  for (const which of [0, 1, 2, 3, 4, 5]) {
    const busy = thinker({ silly: which, mail: [{ id: 2, way: 'out' }] })
    busy.silly = { which, t: 20 }
    hear(busy, at({ silly: which, mail: [{ id: 2, way: 'out' }, { id: 3, way: 'in' }] }))
    let hasBoth = false
    play(busy, 60, () => void (hasBoth ||= busy.silly !== undefined && busy.show !== undefined && busy.show.t > 5))
    expect([hasBoth, busy.show !== undefined]).toEqual([false, true])

    const dressing = thinker({ silly: which })
    dressing.silly = { which, t: 20 }
    dressing.wants = { ...dressing.wants, him: { hat: 'crown' } }
    play(dressing, 60, () => {
      if (dressing.swap !== undefined) expect(dressing.silly).toBe(undefined)
    })
    expect(dressing.outfit).toEqual({ hat: 'crown' })

    const still = thinker({ silly: which })
    still.silly = { which, t: 20 }
    const parts = step(still, true, true)
    expect([still.silly, isWell(parts)]).toEqual([undefined, true])
    expect(isMoving(still)).toBe(false)
  }
})

// ---- Up from his desk for it ----

/** Everything he does while he waits that goes with a working word, by the number it has as a thought. */
const WAITS = IDLES.flatMap(({ id }, place) => (id === 'moonwalk' || (isOurs(id) && sillyAt(-1 - place) !== undefined) ? [-1 - place] : []))
const waitsAs = (id: string): number => -1 - IDLES.findIndex(one => one.id === id)
/** One that walks, one with something beside him, one that jumps, and one with something on his head. */
const FOUR = ['moonwalk', 'ours:baking', 'ours:pouncing', 'ours:frolicking'].map(waitsAs)
/** Him at his desk, just as he starts to get up for it. */
const riser = (now: Partial<Doing>): Live => {
  const live = thinker(now)
  live.untilSilly = 0
  for (let i = 0; i < 9 && live.silly === undefined; i++) step(live)
  return live
}
/** Where the top left of him is, if he is not out of sight, and how far it is from there to where he is next. */
const placeOf = (parts: readonly Part[]): Part | undefined => parts.findLast(([, , w, , color]) => w === 24 && color === '#d97757')
const wayFrom = (one: Part | undefined, other: Part | undefined): number => (one === undefined || other === undefined ? 0 : Math.max(Math.abs(one[0] - other[0]), Math.abs(one[1] - other[1])))

test('at his desk he gets up for what goes with the word, has his desk out of the way for all of it, and sits down where he was', () => {
  expect(WAITS.length >= 100).toBe(true)
  const all = [...WAITS.map((silly, i) => ({ silly, computer: i % COMPUTERS })), ...FOUR.flatMap(silly => Array.from({ length: COMPUTERS }, (_, computer) => ({ silly, computer })))]
  for (const { silly, computer } of all) {
    const what = [sillyAt(silly)?.id, computer]
    const live = riser({ silly, computer })
    expect([...what, live.silly]).toEqual([...what, { which: silly, t: -4 }])
    let [frames, onHisFeet, ducks, farthest] = [0, 0, 0, 0]
    let last = placeOf(step(live))
    while (live.silly !== undefined && frames < 1200) {
      const parts = step(live)
      frames += 1
      if (!isWell(parts)) expect([...what, live.silly, parts.length]).toBe('inside, sharp and little enough to draw')
      if (live.swap !== undefined) ducks += 1
      const now = betweenOf(live).silly
      const is = placeOf(parts)
      // On the way there and back he goes no faster than when he gets up after a no.
      if (now === undefined || now.t === 0) farthest = Math.max(farthest, wayFrom(last, is))
      last = is
      if (now === undefined || now.t === 0 || live.silly?.away !== undefined) continue
      onHisFeet += 1
      if (frames % 5 !== 0) continue
      // Then it is to the dot what he does on his feet, and there is nothing of a desk. Every fifth frame is enough to see that.
      const standing = frame('ponder', timeOf(live), computer, undefined, { helpers: [], room: 0 }, 0, undefined, false, { silly: { which: silly, t: now.t, into: 1 } })
      if (differ(gridOf(parts), gridOf(standing)) > 0) expect([...what, now]).toBe('the same as on his feet')
    }
    const lasts = sillyAt(silly)?.lasts ?? 0
    expect([...what, onHisFeet >= lasts * 3 - 3, frames <= (lasts + 4) * 3 + 14, ducks, farthest <= 4]).toEqual([...what, true, true, 0, true])
    // And there he is again, at the same computer with only his thought.
    expect([...what, live.scene, live.computer, live.untilSilly >= 195]).toEqual([...what, 'think', computer, true])
    const plain = frame('think', timeOf(live), computer, live.shown, { helpers: [], room: 0 }, 0, undefined, false, betweenOf(live))
    expect([...what, betweenOf(live).silly, differ(gridOf(step(live)), gridOf(plain)) <= 9 * 3 + 32]).toEqual([...what, undefined, true])
  }
})

test('as soon as there is something to see of one he tells which it is, once, and not if he is called away before', () => {
  for (const now of [...EVERYWHERE, ...FOUR.flatMap(silly => [{ act: 'think' as Act, computer: 1, silly }, { act: 'ponder' as Act, computer: 0, silly }])]) {
    const live = begin(at(now))
    live.lids.next = 1e9
    const told: [which: number, t: number | undefined][] = []
    const goes = (frames: number, isOver: () => boolean = () => false): void => {
      for (let i = 0; i < frames && !isOver(); i++) {
        step(live)
        if (live.did !== undefined) told.push([live.did, live.silly?.t])
        // As `clawd.tsx` does once it has passed it on.
        delete live.did
      }
    }
    goes(600, () => live.silly !== undefined)
    expect([now, live.silly?.which, told]).toEqual([now, now.silly, []])
    goes(900, () => live.silly === undefined)
    expect([now, told]).toEqual([now, [[now.silly, 1]]])
    // Still on his way up from his desk he has done nothing yet, and he is to do it another time.
    if (now.act !== 'think' || sillyAt(now.silly)?.plays === undefined) continue
    goes(900, () => live.silly !== undefined)
    goes(6)
    hear(live, at({ ...now, act: 'reply' }))
    goes(60)
    expect([now, live.silly, live.scene, told.length]).toEqual([now, undefined, 'reply', 1])
  }
})

test('he gets up for it as late and as seldom as for any other, and only while somebody looks', () => {
  for (const silly of FOUR) {
    const live = begin(at({ silly }))
    const starts: number[] = []
    const ends: number[] = []
    for (let i = 0, was = false; i < 1500; i++) {
      step(live)
      const is = live.silly !== undefined
      if (is !== was) (is ? starts : ends).push(Math.round(i / 3))
      was = is
    }
    const [first = 0, second = 0] = starts
    expect([silly, first >= 40 && first <= 45, second - (ends[0] ?? 0) >= 200]).toEqual([silly, true, true])
    const alone = begin(at({ silly }))
    play(alone, 600, () => expect(alone.silly).toBe(undefined), false)
  }
})

test('called to work from up there he is at it as soon as from any other, wherever he is in it, and without a jump', () => {
  /** How many frames it takes until he is at that, and how far he goes in one of them as he puts it away. */
  const until = (live: Live, next: Partial<Doing> & { act: Act }): { took: number; farthest: number; isFine: boolean } => {
    let last = placeOf(step(live))
    let [took, farthest, isFine] = [0, 0, true]
    hear(live, at({ computer: live.computer, ...next }))
    while (live.scene === 'think' && took < 90) {
      const parts = step(live)
      took += 1
      isFine &&= isWell(parts)
      const is = placeOf(parts)
      if (live.silly !== undefined) farthest = Math.max(farthest, wayFrom(last, is))
      last = is
    }
    return { took, farthest, isFine }
  }
  const NEXT = ['reply', 'command', 'read', 'pause', 'shielded', 'done', 'idle'] as const
  // The longest it takes from one that he does in his chair, whenever that is.
  const usual = NEXT.map(act => Math.max(...Array.from({ length: 15 }, (_, i) => {
    const seated = riser({ silly: 1, computer: 2 })
    play(seated, 60 + i)
    return until(seated, { act }).took
  })))
  let turn = 0
  for (const silly of FOUR) {
    const lasts = (sillyAt(silly)?.lasts ?? 0) * 3
    // Each frame of getting up, some of all the rest, and each of sitting down again, for one thing after another.
    for (const after of [...Array.from({ length: 14 }, (_, i) => i), 40, 90, 151, lasts - 2, ...Array.from({ length: 12 }, (_, i) => lasts + 11 + i)]) {
      const which = turn++ % NEXT.length
      const [act = 'reply', computer] = [NEXT[which], turn % COMPUTERS]
      const live = riser({ silly, computer })
      play(live, after)
      const { took, farthest, isFine } = until(live, { act })
      const what = [act, computer, sillyAt(silly)?.id, after]
      expect([...what, took, took <= (usual[which] ?? 0), isFine]).toEqual([...what, took, true, true])
      // Up there he may be in the middle of a jump, and then he comes down from it.
      expect([...what, farthest, farthest <= 6]).toEqual([...what, farthest, true])
      play(live, 30)
      expect([...what, live.silly]).toEqual([...what, undefined])
    }
  }
})

test('called to work in the middle of it, what he has beside him goes away behind his computer as that comes up, and none of it is left under his screen', () => {
  for (const id of ['ours:baking', 'ours:frolicking', 'ours:pouncing']) {
    for (let computer = 0; computer < COMPUTERS; computer++) {
      const now = { silly: waitsAs(id), computer }
      const live = riser(now)
      while ((live.silly?.t ?? 1e9) < 30) step(live)
      hear(live, at({ ...now, act: 'reply' }))
      let [both, under] = [0, 0]
      while (live.silly !== undefined) {
        const parts = step(live)
        // The frame of his screen, or of the window beside his laptop: nothing else is as wide.
        const screen = parts.findIndex(([, , w, , color]) => w >= 30 && (color === '#7f958a' || color === '#c9d6ce'))
        const he = parts.findLastIndex(([, , w, , color]) => w === 24 && color === '#d97757')
        if (screen < 0 || live.silly?.away === undefined) continue
        both += 1
        expect([id, computer, live.silly.away, he < screen]).toEqual([id, computer, live.silly.away, true])
        // Once there is something to be seen under it, that is what there is with him only standing there.
        const [side, top, , tall] = parts[screen] ?? [0, 0, 0, 0]
        if (top + tall >= HEIGHT) continue
        under += 1
        const now = betweenOf(live)
        const bare = gridOf(frame(live.scene, timeOf(live), computer, live.shown, { helpers: [], room: 0 }, 0, undefined, false, { ...now, ...(now.silly && { silly: { ...now.silly, t: sillyAt(now.silly.which)?.lasts ?? 0 } }) }))
        const others = gridOf(parts).filter((ink, i) => i % WIDTH >= side && i >= Math.round(top + tall) * WIDTH && ink !== bare[i])
        expect([id, computer, live.silly.away, others.length]).toEqual([id, computer, live.silly.away, 0])
      }
      expect([id, computer, both >= 4, under >= 3]).toEqual([id, computer, true, true])
    }
  }
})

test('up from his desk, a click, a message, something else to wear and motion turned down all just end it', () => {
  for (const silly of FOUR) {
    for (const computer of [0, 2, 4]) {
      const up = (now: Partial<Doing> = {}): Live => {
        const live = riser({ silly, computer, ...now })
        play(live, 70)
        expect([silly, live.silly?.away, betweenOf(live).silly?.up]).toEqual([silly, undefined, 1])
        return live
      }
      const clicked = up()
      let parts = step(clicked)
      const [x = 0, y = 0] = placeOf(parts) ?? []
      press(clicked, 0, { type: 'down', button: 'left', x: 0, y: 0, fine: { x: (x + 1) / PER_COLUMN, y: (y + 8) / PER_ROW } } as never, () => parts)
      let smiled = 0
      play(clicked, 90, drawn => {
        parts = drawn
        const isSmiling = drawn.filter(([, , w, tall, color]) => w === 2 && tall === 2 && color === '#1f1e1d').length >= 6
        if (isSmiling && clicked.silly === undefined) smiled += 1
      })
      expect([silly, computer, clicked.silly, smiled > 15, clicked.scene]).toEqual([silly, computer, undefined, true, 'think'])

      const mailed = up({ mail: [{ id: 2, way: 'out' }] })
      hear(mailed, at({ silly, computer, mail: [{ id: 2, way: 'out' }, { id: 3, way: 'in' }] }))
      let hasBoth = false
      play(mailed, 60, () => void (hasBoth ||= mailed.silly !== undefined && mailed.show !== undefined && mailed.show.t > 5))
      expect([hasBoth, mailed.silly, mailed.show !== undefined]).toEqual([false, undefined, true])

      const dressing = up()
      dressing.wants = { ...dressing.wants, him: { hat: 'crown' } }
      play(dressing, 60, () => {
        if (dressing.swap !== undefined) expect(dressing.silly).toBe(undefined)
      })
      expect(dressing.outfit).toEqual({ hat: 'crown' })

      const still = up()
      const drawn = step(still, true, true)
      expect([still.silly, isWell(drawn), isMoving(still)]).toEqual([undefined, true, false])
    }
  }
})

// ---- What becomes of his dots ----

const [INK, PALE, LINE, CLAY] = ['#1f1e1d', '#c9d6ce', '#9aa8a0', '#d97757']
const nth = (id: string): number => SILLIES.findIndex(one => one.id === id)
/** Him `t` into one of them, or only thinking if there is none, with the loop of his plain thought at `plain`. */
const during = ({ act, computer }: { act: Act; computer: number }, plain: number, id?: string, t = 0): Part[] =>
  frame(act === 'ponder' ? 'ponder' : 'think', plain, computer, undefined, { helpers: [], room: 0 }, 0, undefined, false, id === undefined ? {} : { silly: { which: nth(id), t, into: 1 } })
const dotsIn = (parts: readonly Part[], ink: string): Part[] => parts.filter(([, , w, h, color]) => w === 3 && h === 3 && color === ink)
const meet = ([x, y, w, h]: Part, [x2, y2, w2, h2]: Part): boolean => x < x2 + w2 && x2 < x + w && y < y2 + h2 && y2 < y + h
/** At each computer and on his feet. */
const SEATS = EVERYWHERE.filter(({ silly }) => silly === nth('juggle'))
/** Every third of a tenth of a second, as it is drawn. */
const momentsOf = (id: string): number[] => Array.from({ length: (SILLIES[nth(id)]?.lasts ?? 0) * 3 }, (_, i) => i / 3)

test('there are always three dots as he juggles, each in the bubble, in one of his hands or in the air, and they never meet', () => {
  const caught = [0, 1, 2].map(() => new Set<unknown>())
  let throws = 0
  for (const t of momentsOf('juggle')) {
    const all = [0, 1, 2].map(i => whereIs(i, t))
    all.forEach(({ from, to, p }, i) => {
      expect([t, i, p >= 0 && p <= 1]).toEqual([t, i, true])
      if (from === to && from !== 'bubble') caught[i]?.add(from)
      if (from !== to && from !== 'bubble' && to !== 'bubble' && p < 0.02) throws += 1
    })
    const held = all.flatMap(({ from, to }) => (from === to && from !== 'bubble' ? [from] : []))
    expect([t, new Set(held).size]).toEqual([t, held.length])
  }
  // Each of them is thrown by both his hands, four times in all.
  expect([caught.map(hands => hands.size), throws]).toEqual([[2, 2, 2], 12])
  for (const seat of SEATS) {
    for (const t of momentsOf('juggle').filter(t => t >= 6 && t < 80)) {
      const parts = during(seat, t, 'juggle', t)
      const dots = dotsIn(parts, LINE)
      const isApart = dots.every((one, i) => dots.slice(i + 1).every(other => !meet(one, other)))
      // His thought is there all the time, over his head.
      const bubble = parts.find(([, , w, h, color]) => w === 24 && h >= 4 && color === PALE)
      expect([seat.computer, t, dots.length, isApart, bubble !== undefined]).toEqual([seat.computer, t, 3, true, true])
      // One in his hand lies right on top of it.
      const arms = parts.filter(([, , w, h, color]) => (w === 5 || w === 4) && h === 4 && color === CLAY)
      ;[0, 1, 2].forEach(i => {
        const { from, to } = whereIs(i, t)
        const [x = 0, y = 0] = dots[i] ?? []
        if (from === to && from !== 'bubble') expect([seat.computer, t, i, arms.some(([left, top, w]) => top === y + 3 && x >= left && x + 3 <= left + w)]).toEqual([seat.computer, t, i, true])
      })
    }
  }
})

test('with every puff there are more dots in his bubble, all of them inside, until it pops and they drop', () => {
  const { lasts = 0 } = SILLIES[nth('blow')] ?? {}
  const many = momentsOf('blow').map(crammed)
  const puffs = [...new Set(many)]
  expect([many[0], Math.max(...many), many.every((n, i) => n >= (many[i - 1] ?? 0)), puffs.length > 12]).toEqual([3, 27, true, true])
  // He stops for breath in between, with more each time.
  const rests = puffs.filter(n => many.filter(one => one === n).length >= 6)
  expect(rests.length).toBe(4)
  for (const seat of SEATS) {
    let popped = 0
    for (const t of momentsOf('blow')) {
      const parts = during(seat, t, 'blow', t)
      const dots = dotsIn(parts, INK)
      const sides = parts.filter(([, y, w, h, color]) => color === PALE && w > 18 && h > 5 && y < 20)
      const [left, right, top, low] = [Math.min(...sides.map(([x]) => x)), Math.max(...sides.map(([x, , w]) => x + w)), Math.min(...sides.map(([, y]) => y)), Math.max(...sides.map(([, y, , h]) => y + h))]
      const edge = dots.length > 3 ? 0.5 : 0
      if (!dots.every(([x, y]) => x >= left + edge && x + 3 <= right - edge && y >= top + edge && y + 3 <= low - edge)) expect([seat.computer, t]).toBe('with every dot in his bubble')
      if (dotsIn(parts, LINE).length === 27) popped += 1
      if (t > 46 && t < lasts - 8) expect([seat.computer, t, dots.length]).toEqual([seat.computer, t, 0])
    }
    expect([seat.computer, popped >= 9]).toEqual([seat.computer, true])
  }
})

test('he thinks on as he gets tangled and rained on: the dots are those of his plain thought all the while', () => {
  for (const id of ['tangle', 'rain']) {
    for (const seat of SEATS) {
      for (const from of [0, 5, 13, 22, 40]) {
        for (const t of momentsOf(id)) {
          const plain = from + Math.floor(t)
          const [dots, usual] = [dotsIn(during(seat, plain, id, t), INK), dotsIn(during(seat, plain), INK)]
          // It is drawn twice as it goes gray. As a rain cloud it has a hump, and where there is no room for that above it, it comes down by as much.
          const lower = Math.max(0, (dots[0]?.[1] ?? 0) - (usual[0]?.[1] ?? 0))
          const there = usual.map(([x, y, w, h, color]) => String([x, y + lower, w, h, color]))
          if (lower > (id === 'rain' ? 3 : 0) || String([...new Set(dots.map(String))].sort()) !== String(there.sort())) expect([id, seat.computer, from, t, lower, dots.map(String)]).toEqual([id, seat.computer, from, t, lower, there])
        }
      }
    }
  }
})

test('wherever the loop of his plain thought is, these four begin with just what is there and end with what comes next', () => {
  for (const id of ['juggle', 'blow', 'tangle', 'rain']) {
    const { lasts = 0 } = SILLIES[nth(id)] ?? {}
    for (const seat of SEATS) {
      /** His thought alone: all that is over his head. */
      const over = (parts: Part[]): string => {
        const [, head = 0] = parts.findLast(([, , w, , color]) => w === 24 && color === CLAY) ?? []
        return String(gridOf(parts.filter(([x]) => x < 54)).slice(0, head * WIDTH))
      }
      for (let plain = 0; plain < 32; plain++) {
        expect([id, seat.computer, plain, over(during(seat, plain, id, 0)) === over(during(seat, plain)), over(during(seat, plain + lasts, id, lasts)) === over(during(seat, plain + lasts))]).toEqual([id, seat.computer, plain, true, true])
      }
    }
  }
})

// ---- Which one, and how often ----

const nameOf = (which = -1): string => SILLIES[which]?.name ?? 'none'

test('a working word of the terminal gets the one that goes with it, and any other word, or none, just any', () => {
  const wanted = { Flibbertigibbeting: 'Spins', Smooshing: 'Bonks', Bamboozling: 'Gets tangled', Noodling: 'Gets tangled', Juggling: 'Juggles', Marinating: 'Gets rained on', Percolating: 'Blows it up' }
  for (const [word, name] of Object.entries(wanted)) {
    for (let i = 0; i < 20; i++) expect([word, nameOf(sillyFor('think', word)).startsWith(name)]).toEqual([word, true])
    expect(sillyFor('think', word.toLowerCase())).toBe(sillyFor('think', word))
  }
  for (const word of ['Thinking', 'Creating notes.md', 'Working', '', undefined]) {
    const all = new Set(Array.from({ length: 300 }, () => sillyFor('think', word)))
    expect([word, all.size, all.has(undefined)]).toEqual([word, SILLIES.length, false])
  }
  // On his feet there is no desk to bonk, whatever the word.
  for (const word of ['Smooshing', undefined]) expect(new Set(Array.from({ length: 300 }, () => sillyFor('ponder', word))).has(0)).toBe(false)
})

test('about one think in six is a silly one, or as many as were picked', () => {
  const many = (dials: Dials): number => Array.from({ length: 6000 }, () => maybeSilly(sillyChance(dials), 'think')).filter(which => which !== undefined).length
  const inSix = many({})
  expect(inSix > 800 && inSix < 1200).toBe(true)
  const inTwo = many({ silly: 2 })
  expect(inTwo > 2800 && inTwo < 3200).toBe(true)
  expect([many({ silly: 'never' }), many({ silly: 1 })]).toEqual([0, 6000])
})

test('each think is silly or not from beginning to end, nothing else ever is, and the desktop’s own words are not looked at', async ($, on) => {
  const seen: Doing[] = []
  on('state.get', { key: 'crew' }, () => ({ value: { value: seen.at(-1), version: seen.length } }))
  on('state.set', { key: 'crew' }, (_, e) => {
    seen.push(e.value as Doing)
    return { value: { isSet: true, version: seen.length } }
  })
  engine(on)
  let thinks = 0
  let sillies = 0
  for (let i = 0; i < 150; i++) {
    const from = seen.length
    await $.turn.start({ text: 'Juggling', turnId: `t${i}` })
    await $.tool.call({ tool: 'Bash', command: 'ls' })
    for await (const piece of $.turn.step({ turnId: `t${i}`, index: 0, model: 'm', messageCount: 1 })) void piece
    await $.turn.complete({ turnId: `t${i}`, answer: 'x', durationMs: 1, isAborted: false, reason: 'answer' })
    let before: Doing | undefined
    for (const now of seen.slice(from)) {
      const isThinking = now.act === 'think' || now.act === 'ponder'
      if (!isThinking) expect(now.silly).toBe(undefined)
      // Whatever he did in between may have been too quick to be told of, but then he thinks over something else.
      const isSame = before?.act === now.act && before.task === now.task
      if (isThinking && isSame) expect(now.silly).toBe(before?.silly)
      if (isThinking && !isSame) {
        thinks += 1
        sillies += Number(now.silly !== undefined)
      }
      before = now
    }
  }
  expect([thinks > 250, sillies > thinks / 12, sillies < thinks / 3]).toEqual([true, true, true])
})

function engine(on: On): void {
  mock.clock(on, { now: 1_000_000 })
  on('agent.list', () => ({ value: [] }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('tool.call', () => ({ result: {} }))
  on('turn.step', async function* (_, e) {
    yield { kind: 'text', index: 0, text: 'Hello' } as never
    return { turnId: e.turnId, index: e.index, answer: 'Hello', toolUses: [], stopReason: 'end_turn', usage: null } as const
  })
}
