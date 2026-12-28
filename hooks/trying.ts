import type { Doing } from '../types'
import type { Live } from './motion'
import { ease } from './pixels'
import { isScreenAct } from './scenes'
import { isFull, isTrying, nods, PAGE, SLIPS } from './trials'
import type { Pile, Trial, Trying } from './trials'

/**
 * When each of the things that are being tried out comes and goes, a frame at a time. `trials.ts` has what they look like. With none
 * of them ticked there is nothing in here, and nothing is done.
 */

/** Tenths of a second in a frame. */
const FRAME = 1 / 3
/** What he takes notice of for a moment, whatever he is doing, by the trial it belongs to. He finishes with one before the next. */
type Notice = 'page'
export type Trials = {
  /**
   * The pile: how high it is, and was told to be, in his pixels; how many frames it has been coming up and going down, and whether it only
   * goes to come up lower; how far a page is on its way down, and how many frames are left until the next; and as he presses it,
   * how high it was and how wide it is.
   */
  pile: { high: number; told: number; risen: number; ducked: number; isLess: boolean; falls?: number; rests: number; from?: number; give: number }
  /** How many there were so far of each, those he has yet to notice, for how many frames by now, and the one he is at: how far into it, and how high the pile is that a page goes onto. */
  seen: Readonly<Record<Notice, number>>
  due: { [what in Notice]?: number }
  minds?: { what: Notice; t: number; onto?: number }
}
const isOn = (live: Live, id: Trial): boolean => isTrying(id, live.chosen)

// ---- The pile ----

/** Frames it takes to come up as a whole and to go, a page to fall, and until the next one does. */
const [RISES, SINKS, FALLS, RESTS] = [13, 10, 14, 9] as const
/** Between which moments of a press he comes down on it, for how long after that it still gives, and how flat it can get. */
const [LANDS, GIVES, FLAT] = [[7.5, 10.5], [9, 14], 2.5] as const
/** Goes down to more than half each time, and never quite away. */
const pressed = (high: number): number => Math.min(high, Math.max(FLAT, high * 0.55))
/** How high it is to be by now. */
const wants = (live: Live): number => (isOn(live, 'pile') ? (live.doing.pile ?? 0) * PAGE : 0)
/** The idles that walk through its place. They wait while it is there. */
export const THROUGH_IT: readonly string[] = ['stroll', 'moonwalk', 'trip']
export const isInWay = (live: Live, { id }: { id: string }): boolean => THROUGH_IT.includes(id) && (live.trials.pile.high > 0 || wants(live) > 0)
const isSitting = ({ scene, swap, press }: Live): boolean => scene === 'compact' && swap === undefined && press !== undefined && press.up === 1 && press.isLeaving !== true
const movePile = (live: Live, isStill: boolean, walksThrough: boolean): void => {
  const { pile } = live.trials
  const high = wants(live)
  if (pile.high === 0 && high === 0) return
  if (high < pile.told) pile.isLess = true
  pile.told = high
  // At the bar one of the two beside him stands there.
  const isBar = live.scene === 'bar'
  if (isStill) return void Object.assign(pile, { high, risen: isBar ? 0 : RISES, ducked: 0, isLess: false, falls: undefined, rests: 0, from: undefined, give: 0 })
  pile.give = 0
  // Your page lies down on it first.
  if (live.trials.minds?.what === 'page') return
  // He comes down on his laptop, and with that on the pile. What is left of it goes once he is off.
  if (isSitting(live) && !isBar && pile.risen === RISES) {
    const p = live.press?.p ?? 0
    if (p < LANDS[0]) pile.from = pile.high
    else if (pile.from !== undefined) pile.high = pile.from + (pressed(pile.from) - pile.from) * ease(p, ...LANDS)
    if (p > GIVES[0] && p < GIVES[1]) pile.give = Math.sin(((p - GIVES[0]) / (GIVES[1] - GIVES[0])) * Math.PI)
    return
  }
  delete pile.from
  if (pile.isLess || isBar) {
    if (pile.risen > 0) pile.ducked += 1
    if (pile.ducked < SINKS && pile.risen > 0) return
    // Out of sight it is as high as it should be, and comes up again if that is anything.
    Object.assign(pile, { high, risen: 0, ducked: 0, isLess: false })
    delete pile.falls
  } else if (pile.risen < RISES) pile.risen += 1
  else if (pile.falls !== undefined) {
    pile.falls += 1 / FALLS
    if (pile.falls < 1) return
    pile.high = Math.min(high, pile.high + PAGE)
    pile.rests = RESTS
    delete pile.falls
  } else if (pile.rests > 0) pile.rests -= 1
  else if (pile.high < high && !walksThrough && live.arriving === undefined && live.scene !== 'compact') pile.falls = 0
}
const pileOf = ({ trials: { pile } }: Live): Pile | undefined => {
  const { high, risen, ducked, give, falls } = pile
  if ((high === 0 && falls === undefined) || risen === 0) return undefined
  const [up, down] = [risen / RISES - 1, ducked / SINKS]

  // It comes up a touch too far, and goes as he ducks himself.
  return { high: high - give, drop: (high + 2) * (ducked > 0 ? down * down : -(2.4 * up ** 3 + 1.4 * up ** 2)), give: give / 2, falls }
}

// ---- What he takes notice of ----

/** How many frames late he may be with it: after that nobody would know what it is about. And for how long it is there with less motion. */
const [LATE, STILL] = [90, 60] as const
/** When your page only stands there. */
const STANDS = 6
const LASTS: Readonly<Record<Notice, number>> = { page: SLIPS }
const countsOf = ({ written = 0 }: Doing): Trials['seen'] => ({ page: written })
/** Takes in what he was just told: whatever there is one more of is due. */
export const hearTrials = (live: Live): void => {
  const { trials, doing } = live
  const counts = countsOf(doing)
  for (const what of Object.keys(counts) as Notice[]) if (counts[what] > trials.seen[what] && isOn(live, what)) trials.due[what] ??= 0
  trials.seen = counts
}
/** Whether he only sits at his work or thinks, and has his eyes and hands to himself. */
const isFree = ({ scene, swap, arriving, show, stop, isLookingUp, isChanging, shake }: Live): boolean =>
  (scene === 'ponder' || scene === 'think' || isScreenAct(scene)) && swap === undefined && arriving === undefined && show === undefined && stop === undefined && isLookingUp !== true && isChanging !== true && shake === undefined
const notice = (live: Live, isStill: boolean): void => {
  const { trials } = live
  const { due, minds, pile } = trials
  if (minds !== undefined) {
    minds.t += FRAME
    if (minds.t < (isStill ? STILL * FRAME : LASTS[minds.what])) return
    if (minds.onto !== undefined && !isFull(minds.onto)) pile.high += PAGE
    return void delete trials.minds
  }
  for (const what of Object.keys(due) as Notice[]) {
    due[what] = (due[what] ?? 0) + 1
    if ((due[what] ?? 0) > LATE || !isOn(live, what)) delete due[what]
  }
  const [what] = Object.keys(due) as Notice[]
  if (what === undefined || !isFree(live)) return
  // Whatever silly thing he is at he puts away first.
  if (live.silly !== undefined) return void (live.silly.away ??= 0)
  const isOnto = what === 'page' && pile.high > 0 && pile.risen === RISES
  trials.minds = { what, t: 0, ...(isOnto && { onto: pile.high }) }
  delete due[what]
}
/** Whether he has to stay where he is until he is done with it. */
export const isMinding = ({ trials }: Live): boolean => trials.minds !== undefined

// ---- All of them ----

/** Whatever is there already as he is first drawn. If he is only just turning up, the pile comes a page at a time. */
export const trialsFrom = (live: Pick<Live, 'doing' | 'chosen' | 'scene' | 'arriving'>): Trials => {
  const high = isTrying('pile', live.chosen) && live.arriving === undefined ? (live.doing.pile ?? 0) * PAGE : 0

  return { pile: { high, told: high, risen: live.scene === 'bar' ? 0 : RISES, ducked: 0, isLess: false, rests: 0, give: 0 }, seen: countsOf(live.doing), due: {} }
}
/** One frame of all that. `walksThrough` is while he passes the time where the pile would be. */
export const tryOn = (live: Live, isStill: boolean, walksThrough: boolean): void => {
  notice(live, isStill)
  movePile(live, isStill, walksThrough)
}
/** Whether any of it moves, and so there is something new to draw every frame. */
export const isTryingOn = ({ trials: { pile, minds } }: Live): boolean => minds !== undefined || pile.falls !== undefined || pile.ducked > 0 || (pile.risen > 0 && pile.risen < RISES) || pile.from !== undefined
/** What there is of it to draw. With less motion a page is simply there for a while, and he doesn't nod. */
export const tryingOf = (live: Live, isStill = false): Trying | undefined => {
  const pile = pileOf(live)
  const { minds } = live.trials
  if (minds === undefined) return pile && { pile }
  const page = { t: isStill ? STANDS : minds.t, onto: minds.onto }

  return { pile, page, minds: isStill ? undefined : nods(minds.t) }
}
