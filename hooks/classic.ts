import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Classic, Visit } from '../types'

/**
 * A terminal's classic layout has no place beside the message box, so there he can only have rows of his own above it. They
 * are taken from the conversation, so nobody gets that without picking it, in his wardrobe or with `/clawd on`. It is kept
 * the same way as how many minis he may have beside him.
 */
export const CLASSIC = [
  ['off', 'Off'],
  ['on', 'While Claude works'],
] as const
/** Until it has been looked up here, there is nothing. */
export const classic = atom({ plugin: 'busy-clawd', key: 'classic' } as const, null as Classic | null)
const KEPT = 'classic'

/** Which it is, whatever was kept or sent: only this one word has him there. */
export const classicFrom = (kept: unknown): Classic => (kept === 'on' ? 'on' : 'off')

/** What was picked here and is not in the store yet, and how many times anything was. */
let unkept: Classic | undefined
let picks = 0

/** Puts it away for all sessions. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  const which = unkept
  if (which === undefined) return
  await $.store.set(KEPT, which)
  if (unkept === which) unkept = undefined
}
/** Has him come there from now on, or no more: here at once, and in the other sessions from their next message. */
export async function keepClassic($: EngineInterface, which: Classic): Promise<void> {
  picks += 1
  unkept = classicFrom(which)
  await update($, classic, () => classicFrom(which)).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** Which it is now. Nothing waits for the store to say. */
export async function classicNow($: EngineInterface): Promise<Classic> {
  return classicFrom(await read($, classic))
}
/** Takes over what was last picked, in this session or another. If there is no telling, it stays as it is. */
export async function lookAtClassic($: EngineInterface): Promise<void> {
  if (unkept !== undefined) return putAway($)
  const before = picks
  const which = classicFrom(await $.store.get(KEPT))
  // Something picked meanwhile is newer than what was looked up.
  if (picks === before && (await classicNow($)) !== which) await update($, classic, latest => (picks === before ? which : latest))
}

// ---- When he is there ----

/**
 * Only while Claude works. What the classic layout has drawn last stays in the terminal when Claude Code ends, and nobody is
 * told before it does, so at rest he must be gone already. Then nothing moves either while someone reads further up.
 */
const visit = atom({ plugin: 'busy-clawd', key: 'visit' } as const, 'gone' as Visit)
/** How long he has to go down behind the message box, in milliseconds. */
const GOES_DOWN = 350
type Timer = ReturnType<EngineInterface['clock']['after']>
let leaving: Timer | undefined
/** Where he is to be. Read as it is written, so whichever write lands last holds the latest. */
let wanted: Visit = 'gone'
/** Whether Claude Code is about to end, or to start afresh. */
let isEnding = false
async function go($: EngineInterface, to: Visit): Promise<void> {
  wanted = to
  if ((await read($, visit)) !== to) await update($, visit, () => wanted)
}
/** Where he is just now. */
export async function visitNow($: EngineInterface): Promise<Visit> {
  return read($, visit)
}
/** Has him come when Claude begins to work and leave when it is over: at once if it was cut short, as Claude Code may be about to end as well. */
export async function comeOrGo($: EngineInterface, isWorking: boolean, isCut: boolean): Promise<void> {
  if (isEnding || (!isWorking && wanted === 'leaving' && !isCut)) return
  leaving?.cancel()
  leaving = undefined
  if (isWorking) return go($, 'here')
  if (isCut || wanted === 'gone') return go($, 'gone')
  leaving = $.clock.after(GOES_DOWN, () => void go($, 'gone').catch(() => undefined))
  await go($, 'leaving')
}
/** Until he is off the screen, in milliseconds. */
const WIPED = 100
/** Has him gone before Claude Code ends in the middle of something, if that was typed. */
export async function goFirst<T>($: EngineInterface, end: () => Promise<T>): Promise<T> {
  isEnding = true
  try {
    if ((await classicNow($)) === 'on' && (await visitNow($)) !== 'gone') {
      await go($, 'gone')
      await $.clock.sleep(WIPED)
    }
  } catch {
    // Nobody is kept from leaving because of him.
  }
  try {
    return await end()
  } finally {
    isEnding = false
  }
}
