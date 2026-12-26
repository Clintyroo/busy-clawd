import type { Shell } from '../types'
import { during, him, isIn, mug } from './idles'
import { BLUE, CLAY, ease, GOLD, GRAY, HAND, hand, INK, LINE, paint, PALE, PAPER, pick, put, r, RED, times } from './pixels'
import type { Look } from './pixels'

/**
 * The four times something is out of the ordinary: he can't get through to Claude, the usage has run out, a helper's
 * work comes to nothing, and a command still runs after he has left his desk.
 */

const BLACK = '#0c0c0c'
const TERM_GREEN = '#5fd38a'
const TERM_GRAY = '#8b9691'
/** The empty part of the bars, and of the signal. */
const DIM = '#3a4742'

/** A small picture in whole pixels, a row at a time. */
const sign = (x: number, y: number, rows: readonly string[], color: string): void =>
  rows.forEach((row, j) => {
    for (const run of row.matchAll(/#+/g)) put(x + run.index, y + j, run[0].length, 1, color)
  })
const CROSS = ['##..##', '.####.', '..##..', '.####.', '##..##'] as const
const TICK = ['.......##', '......##.', '##...##..', '.##.##...', '..###....', '...#.....'] as const

// ---- He can't get through ----

/** The rows of a signal, by part: its dot, then its three arcs. */
const FAN: readonly (readonly (readonly [number, number, number])[])[] = ([[0, 2.4], [5, 7.4], [9.6, 12], [14.2, 16.6]] as const).map(([near, far]) => {
  const runs: [number, number, number][] = []
  for (let y = -17; y <= 2; y++) {
    let from: number | undefined
    for (let x = -14; x <= 14; x++) {
      const [a, b] = [x + 0.5, y + 0.5]
      const d = Math.hypot(a, b)
      const isOn = d >= near && d < far && (near === 0 || Math.abs(a) <= -b + 0.5)
      if (isOn) from ??= x
      else if (from !== undefined) {
        runs.push([from, y, x - from])
        from = undefined
      }
    }
  }
  return runs
})
/** One try, in tenths of a second: he presses a key, the signal climbs, and it goes out again. */
export const TRY = 35
const GOES_OUT = 18
/** From here on, what is on that screen is the signal getting through after all. */
export const THROUGH = 1_000_000
const FULL = 12
const levelAt = (t: number): number => {
  if (t >= THROUGH) return Math.min(4, 2 + Math.floor((t - THROUGH) / 3))
  const p = t % TRY

  return p < 3 ? 1 : p < 9 ? 2 : p < GOES_OUT ? 3 : 1
}
/** A signal that climbs and never gets there, with a small cross beside it until it does. */
export const signal = (x: number, y: number, w: number, h: number, t: number): void => {
  r(x, y, w, h, INK)
  const [cx, cy] = [x + w / 2, y + Math.round(h / 2) + 7]
  FAN.forEach((runs, i) => runs.forEach(([a, b, c]) => r(cx + a, cy + b, c, 1, i < levelAt(t) ? BLUE : DIM)))
  if (t < THROUGH) [[0, 0], [4, 0], [2, 2], [0, 4], [4, 4]].forEach(([a = 0, b = 0]) => r(cx + 7 + a, cy - 3 + b, 2, 2, RED))
}
/** Where it can stop: gone out after a try, or all of it lit. */
export const signalRest = (t: number): number => (t >= THROUGH ? THROUGH + FULL : Math.max(t, t - (t % TRY) + GOES_OUT))

/** In every fourth try he leans in to peer at it, in the next he shrugs, and the other two he only watches. */
const LEANS = [18, 30] as const
const SHRUGS = [53, 62] as const
const isPeering = (t: number): boolean => isIn(t % (4 * TRY), ...LEANS)
const isAsking = (t: number): boolean => isIn(t % (4 * TRY), ...SHRUGS)
/** How he sits there `t` into it, with `screen` as far as the signal is. `leaving` is how far he is on his way to something else. */
export const trying = (t: number, screen: number, leaving: number): { lean: number; shrug: number; ex: number; look: Look } => ({
  lean: 2 * during(t % (4 * TRY), ...LEANS, 3) * (1 - leaving),
  shrug: 4 * during(t % (4 * TRY), ...SHRUGS, 2) * (1 - leaving),
  ex: isAsking(t) ? -1 : screen >= THROUGH ? 0 : 2,
  look: screen >= THROUGH + 8 ? 'happy' : 'open',
})

// ---- The usage has run out ----

/** His screen going dark as an old one does, closing to a line. `u` is how far it has got, from 0 to 1. */
export const goesOff = (x: number, y: number, w: number, h: number, u: number): void => {
  if (u >= 1) return r(x, y, w, h, INK)
  const shut = Math.round((h / 2 - 1) * Math.min(1, u * 1.4))
  r(x, y, w, shut, INK)
  r(x, y + h - shut, w, shut, INK)
  if (u <= 0.7) return
  r(x, y + h / 2 - 1, w, 2, INK)
  r(x + w / 2 - 24 * (1 - u), y + h / 2 - 1, 48 * (1 - u), 1, PALE)
}
/** His nightcap, on a head whose top is at `y`. It comes and goes over the top: `on` is how far down it is, from 0 to 1. */
export const nightcap = (y: number, on: number): void => {
  if (on <= 0) return
  const top = y - Math.round(34 * (1 - ease(on, 0, 1)))
  r(12, top - 5, 22, 3, BLUE)
  r(11, top - 8, 19, 3, BLUE)
  r(13, top - 10, 12, 2, BLUE)
  r(8, top - 6, 4, 7, BLUE)
  r(6, top + 1, 5, 5, PAPER)
  r(11, top - 2, 26, 3, PAPER)
}
/** One quiet round: a sip of cocoa, and later he nods off for a moment and catches himself. */
const NIGHT = 240
const SIPS = [40, 54] as const
const NODS = [120, 136, 141, 143] as const
const WIDE_AWAKE = 150
const isStirring = (t: number): boolean => isIn(t % NIGHT, ...SIPS) || isIn(t % NIGHT, NODS[0], NODS[3])
/** Standing there with his nightcap and his cocoa, as far as they have come, from 0 to 1. */
export const goodnight = (t: number, cap: number, cocoa: number, leaving: number): void => {
  const p = t % NIGHT
  const has = ease(cocoa, 0, 1)
  const sip = during(p, ...SIPS, 5) * (1 - leaving)
  const nod = (ease(p, NODS[0], NODS[1]) - ease(p, NODS[2], NODS[3])) * (1 - leaving)
  const isSettling = leaving === 0 && cocoa > 0 && cocoa < 0.5
  const squash = (isSettling ? 1 : 0) + 2.4 * nod
  const isAwake = cap < 1 || cocoa < 0.5 || leaving > 0 || isIn(p, NODS[3] - 1, WIDE_AWAKE)
  const isShut = sip > 0.7 || nod > 0.6
  him({ squash, right: sip - has, look: isShut ? 'shut' : isAwake ? 'open' : 'none', ey: cap < 1 ? -2 * (1 - ease(cap, 0, 1)) : 0 })
  const y = 28 + Math.round(squash)
  // Heavy eyes: only the lower half of them.
  if (!isShut && !isAwake) [16, 30].forEach(x => (paint.isBlinking ? r(x - 1, y + 6, 4, 1, INK) : r(x, y + 6, 2, 2, INK)))
  nightcap(y, cap)
  if (has <= 0) return
  const [a, b] = [38 - sip * 14, 48 - has * 13 - sip + nod]
  mug(a, b, t)
  hand(a + 5, b + 1)
}

/** Whether he is in the middle of a movement there that is worth drawing between one tenth of a second and the next. */
export const isGesturing = (scene: string, t: number): boolean => (scene === 'stuck' ? isPeering(t) || isAsking(t) : scene === 'spent' && isStirring(t))

// ---- A helper's work comes to nothing ----

/** How long it takes over it before it ducks, in tenths of a second. */
export const GIVES_OUT = 21.5
/** When he glances across at it, from and to. */
export const NOTICED = [5, 20] as const
/**
 * A helper whose work failed or was stopped, `u` tenths of a second ago: its little screen gives out, it taps the side
 * twice, shrugs and shuts the lid. Only one that failed gets the cross and the smoke, since nothing went wrong otherwise.
 */
export const gaveOut = (u: number, hasFailed: boolean, hat: string, isBlinking: boolean): void => {
  const nudge = isIn(u, 5.5, 7) || isIn(u, 8.5, 10) ? 1 : 0
  const shrug = during(u, 11.5, 18, 2)
  const isReaching = isIn(u, 4, 11)
  const top = 37 + Math.round(u < 1.5 ? -1 : -shrug)
  const lid = Math.round(13 - 12 * ease(u, 17.5, 21))
  r(17 + nudge, 45 - lid, 16, lid, GRAY)
  if (lid > 2) r(18 + nudge, 46 - lid, 14, lid - 2, BLACK)
  if (lid === 13 && hasFailed) sign(22 + nudge, 36, CROSS, RED)
  r(14 + nudge, 45, 20, 2, PALE)
  r(14 + nudge, 47, 20, 1, GRAY)
  // A wisp of smoke off the top.
  if (hasFailed) [1, 4].forEach((from, i) => {
    const v = (u - from) / 9
    const size = v > 0.6 ? 1 : 2
    if (v > 0 && v < 1) r(27 + i * 2 + Math.sin(v * 5) * 1.5, 30 - v * 9, size, size, LINE)
  })
  ;[2, 4, 9, 11].forEach(q => r(q + nudge, 45, 1, 3, CLAY))
  r(nudge, top + 4 - 3 * shrug, 2, 2, CLAY)
  r(12 + nudge, top + 4 - (isReaching ? 3 : 3 * shrug), 2, 2, CLAY)
  r(1 + nudge, top, 12, 46 - top, CLAY)
  if (u < 11) r(13 + nudge + (isReaching ? 1 : 0), isReaching ? 38 : 41, 2, 2, HAND)
  // At its laptop, and then at him.
  const ex = u < 11 ? 1 : 0
  ;[3, 10].forEach(q => (shrug > 0.5 || isBlinking ? r(q + ex - (ex > 0 ? 1 : 0) + nudge, top + 3, 2, 1, INK) : r(q + ex + nudge, top + 2, 1, 2, INK)))
  r(5 + nudge, top - 4, 4, 2, hat)
  r(3 + nudge, top - 2, 8, 2, hat)
}
/** In a narrow window it is only a picture on his screen, and there the call drops. */
export const callDrops = (x: number, y: number, w: number, h: number, hasFailed: boolean): void => {
  r(x, y, w, h, BLACK)
  if (hasFailed) sign(x + Math.floor(w / 2) - 3, y + Math.floor(h / 2) - 3, CROSS, RED)
}

// ---- A command still running ----

/** How long the little terminal shows how it went before it sinks away, in tenths of a second. */
export const showsEnd = (how: Shell): number => (how === 'stopped' ? 6 : 11)
/** The little terminal he left on: how long it has been, how far down it is, and how long ago its last command ended, and how. */
export type LeftOn = { t: number; drop: number; over?: number | undefined; how: Shell }
export const leftOn = ({ t, drop, over, how }: LeftOn): void => {
  const { drop: his } = paint
  paint.drop = drop
  r(63, 23, 21, 17, GRAY)
  r(64, 24, 19, 15, BLACK)
  r(71, 40, 5, 5, GRAY)
  r(67, 45, 13, 3, PALE)
  if (over === undefined) {
    r(66, 26, 1, 1, TERM_GREEN)
    r(67, 27, 1, 1, TERM_GREEN)
    r(66, 28, 1, 1, TERM_GREEN)
    r(69, 27, 4, 1, PAPER)
    r(74, 27, 6, 1, PAPER)
    const last = Math.floor(t / 13)
    times(3, j => {
      const long = pick([12, 7, 10, 14, 6, 11, 8], last + j)
      const typed = j === 2 ? Math.min(long, (t % 13) * 1.6) : long
      r(66, 30 + j * 3, typed, 1, (last + j) % 4 === 0 ? GOLD : TERM_GRAY)
      if (j === 2) r(67 + typed, 29 + j * 3, 1, 2, TERM_GREEN)
    })
    // The tick is drawn from left to right, and a command that was only stopped leaves the screen dark.
  } else if (how === 'completed') sign(69, 29, TICK.map(row => row.slice(0, Math.ceil(over * 4))), TERM_GREEN)
  else if (how === 'failed') sign(70, 29, CROSS, RED)
  paint.drop = his
}
