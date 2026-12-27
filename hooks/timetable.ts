import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Everyone, Held, Step, Timetable } from '../types'
import { lookAgain } from './closet'
import { HERE, hasPlans, isInSeason, nextAt, nextEdge, NO_PLANS, seasonEdge, skipOf, stepped, timetableFrom, wearsAt } from './schedule'
import type { Now, Span } from './schedule'

/**
 * What is scheduled, kept the way `closet.ts` keeps the favourites, and the clock that goes with it. All sessions share it in
 * `$.store`, which nothing waits for. The rules are in `schedule.ts`. Without a schedule nothing is written here and no timer
 * is set.
 */

const KEPT = 'schedule'
/** Held by the engine as well, so that a reload loses nothing. */
const held = atom({ plugin: 'busy-clawd', key: 'schedule' } as const, null as Held | null)
/** Changes when it is time for something else, so that they are drawn again. */
const rings = atom({ plugin: 'busy-clawd', key: 'rings' } as const, '')

let kept: unknown
let steps: readonly Step[] = []
let isKnown = false
/** The two together, as it counts here. */
let table: Timetable = NO_PLANS
const put = (from: unknown, then: readonly Step[]): void => {
  kept = from
  steps = then
  isKnown = true
  table = timetableFrom(steps.reduce(stepped, kept))
}
/** How many times it was changed in the store from here: what was looked up before that is old. */
let turns = 0

/** What is left of it after a reload. */
async function recall($: EngineInterface): Promise<void> {
  const left = await read($, held).catch(() => null)
  if (!isKnown && left !== null) put(left.kept, left.steps)
}
/** What there is to know of the schedule, looked up the first time. */
async function tableNow($: EngineInterface): Promise<Timetable> {
  await recall($)
  if (!isKnown) {
    const value = await $.store.get(KEPT).catch(() => undefined)
    if (!isKnown) put(value, [])
  }

  return table
}
/** Has the drawing, the window and the engine know of it, unless they do. */
async function tell($: EngineInterface): Promise<void> {
  const now = await read($, held)
  const isNothing = now === null && steps.length === 0 && (kept ?? null) === null
  // Read as it is written, so whichever write lands last holds the latest.
  const latest = (): Held => ({ kept: kept ?? null, steps })
  if (!isNothing && JSON.stringify(now) !== JSON.stringify(latest())) await update($, held, latest)
}

// ---- The clock ----

type Timer = ReturnType<EngineInterface['clock']['after']>
let looking: Timer | undefined
/** From when until when there is no need to look at the clock. */
let quiet: readonly [number, number] | undefined
/** He looks at the clock again at least this often, in milliseconds: a timer stands still while the computer sleeps, and the clock may be set. */
const LOOKS_EVERY = 30 * 60_000
/** With nothing to look at it for but the season, once a day will do until that is near. */
const A_DAY = 24 * 60 * 60_000
/** Whether nobody ever picked anything for him, so that he has a hat for the season. `closet.ts` finds that out. */
let isUnpicked = false
/** For how long he waits for the store when it is time. */
const PATIENCE = 1500
/** Sets a timer for the next time something begins or ends, and has them drawn again if anything did. */
async function keepTime($: EngineInterface): Promise<void> {
  const now = hasPlans(table) || isUnpicked ? await $.clock.now() : undefined
  looking?.cancel()
  looking = quiet = undefined
  const ring: unknown[] = []
  if (now !== undefined && (hasPlans(table) || isUnpicked)) {
    const togo = Math.min(nextEdge(table, now), isUnpicked ? seasonEdge(now) : Number.POSITIVE_INFINITY) - now
    const wait = Math.max(1, Math.min(hasPlans(table) || togo <= A_DAY ? LOOKS_EVERY : A_DAY, togo))
    quiet = [now, now + wait]
    looking = $.clock.after(wait, () => void lookAtClock($).catch(() => undefined))
    if (hasPlans(table)) {
      const { span, isByHand, waiting, skipped } = wearsAt(table, now)
      // With the day in it as well, the window doesn't say "tomorrow" for long after midnight.
      ring.push(HERE.at(now).day, ...(span === undefined ? [''] : [span.entry.id, span.day, isByHand]), ...[...waiting, ...skipped].map(({ entry }) => entry.id))
    }
    if (isUnpicked && isInSeason(now)) ring.push('season')
  }
  if ((await read($, rings)) !== ring.join('/')) await update($, rings, () => ring.join('/'))
}
/** Follows the season as well, for as long as nobody has picked anything. */
export async function followSeason($: EngineInterface, isWanted: boolean): Promise<void> {
  if (isWanted === isUnpicked) return
  isUnpicked = isWanted
  await keepTime($)
}
/**
 * It may be time. Another session may have changed the schedule since, or picked the first thing of all, so that is looked
 * up first, but not for long.
 */
async function lookAtClock($: EngineInterface): Promise<void> {
  let patience: Timer | undefined
  const enough = new Promise<void>(go => {
    patience = $.clock.after(PATIENCE, go)
  })
  await Promise.race([(isUnpicked ? lookAgain($) : lookUp($)).catch(() => undefined), enough])
  patience?.cancel()
  await keepTime($)
}

/** What is on now, and what comes next. There is none of it without a schedule. */
export type Plan = { table: Timetable; at: number; now: Now; next?: { at: number; then: Now } }
async function planNow($: EngineInterface): Promise<Omit<Plan, 'next'> | undefined> {
  await read($, rings)
  const all = await tableNow($)
  if (!hasPlans(all)) return undefined
  const at = await $.clock.now()
  // The computer slept through it, or its clock was set. Nothing can be written while something is drawn, so only right after.
  if (quiet !== undefined && (at < quiet[0] || at >= quiet[1])) {
    quiet = undefined
    $.clock.after(1, () => void keepTime($).catch(() => undefined))
  }

  return { table: all, at, now: wearsAt(all, at) }
}
/** What they wear by the schedule now, if anything is on. Always by the clock, so whoever is drawn at any time is dressed for it. */
export async function scheduledNow($: EngineInterface): Promise<Everyone | undefined> {
  return (await planNow($))?.now.everyone
}
/** The whole schedule, and how things stand, for the window. */
export async function scheduleNow($: EngineInterface): Promise<{ table: Timetable; plan?: Plan }> {
  const plan = await planNow($)
  if (plan === undefined) return { table: await tableNow($) }
  const next = nextAt(plan.table, plan.at)

  return { table: plan.table, plan: { ...plan, ...(next !== undefined && { next }) } }
}

// ---- Keeping it ----

/** Tries at writing it while other sessions do the same. */
const TRIES = 20
let isPutting = false
/** Puts away for all sessions what isn't yet. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  if (isPutting || steps.length === 0) return
  isPutting = true
  try {
    for (let tries = 0; steps.length > 0; ) {
      const now = steps
      // Changed as it is now, and only written if it still is: another session may have changed something else.
      const { value, version } = await $.store.get(KEPT, { isVersioned: true })
      const next = now.reduce(stepped, value)
      const { isSet } = await $.store.set(KEPT, next, { ifVersion: version })
      if (!isSet && ++tries < TRIES) continue
      if (!isSet) return
      turns += 1
      put(next, steps.slice(now.length))
    }
  } finally {
    isPutting = false
    await tell($).catch(() => undefined)
    await keepTime($).catch(() => undefined)
  }
}
/** Takes over what it is by now, in this session or another. If there is no telling, it stays as it is. */
async function lookUp($: EngineInterface): Promise<void> {
  const before = turns
  const value = await $.store.get(KEPT)
  // Something changed meanwhile is newer than what was looked up.
  if (turns === before) put(value, steps)
  await tell($)
}
/** The same, as a session starts, with every message and after a reload, and what couldn't be put away until now is tried again. */
export async function lookAtSchedule($: EngineInterface): Promise<void> {
  await recall($)
  void putAway($).catch(() => undefined)
  await lookUp($).catch(() => undefined)
  await keepTime($)
}

/** Does something to the schedule: here at once, and in the other sessions from their next message or look at the clock. */
export async function plan($: EngineInterface, step: Step): Promise<void> {
  await tableNow($)
  put(kept, [...steps, step])
  await tell($).catch(() => undefined)
  await keepTime($).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** The same for something that is new or was changed: if it is on now it is put on at once, whatever they were dressed in by hand. */
export async function planEntry($: EngineInterface, step: Extract<Step, { is: 'put' | 'switched' }>): Promise<void> {
  await tableNow($)
  const id = step.is === 'put' ? step.entry.id : step.id
  const then = timetableFrom([...steps, { ...step, isNow: true }].reduce(stepped, kept))
  const { span } = wearsAt(then, await $.clock.now())
  await plan($, { ...step, isNow: span?.entry.id === id })
}
/** Leaves out something that is on, for today. */
export async function skip($: EngineInterface, span: Span): Promise<void> {
  await plan($, { is: 'skipped', skip: skipOf(span, await $.clock.now()) })
}
/** They were dressed by hand. Over something scheduled that counts until it is over. */
export async function dressOver($: EngineInterface, everyone: Everyone): Promise<void> {
  const span = (await planNow($))?.now.span
  if (span !== undefined) await plan($, { is: 'dressed', byHand: { id: span.entry.id, day: span.day, everyone } })
}
