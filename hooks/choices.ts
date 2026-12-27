import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { chosenFrom } from './repertoire'
import type { Chosen } from './repertoire'

/**
 * Which of the things he can do are ticked, which is picked in his wardrobe. A session has it in `$.state`, so that it counts
 * at once, and all sessions share it in `$.store`, as they do with what everyone wears. Only what differs from how he comes is
 * kept, so whoever never picked anything has nothing there.
 */

/** Until anything was picked, there is nothing. */
export const choices = atom({ plugin: 'busy-clawd', key: 'choices' } as const, null as Chosen | null)
const KEPT = 'choices'
/** Something done to them, worked out from what they are by then. Done twice it is as if done once. */
type Pick = (now: Chosen) => Chosen

/** As the store last had them, what was picked here and is not in there yet, and the two together, as it counts here. */
let kept: Chosen = {}
let unkept: readonly Pick[] = []
let chosen: Chosen = {}
let isKnown = false
/** How many times they were changed in the store from here: what was looked up before that is old. */
let turns = 0
const put = (from: Chosen, then: readonly Pick[]): void => {
  kept = from
  unkept = then
  chosen = then.reduce((now, pick) => pick(now), from)
  isKnown = true
}
const isSame = (one: Chosen, other: Chosen): boolean => Object.keys(one).length === Object.keys(other).length && Object.entries(one).every(([key, is]) => other[key] === is)

/** What is ticked, as far as he knows by now, for where nothing can be waited for. */
export const chosenHere = (): Chosen => chosen
/** The same for a drawing, which waits for the store the first time, as it does for what everyone wears. */
export async function chosenNow($: EngineInterface): Promise<Chosen> {
  // Read whatever is known, or a drawing that goes by it wouldn't hear when it changes.
  const now = await read($, choices)
  if (isKnown) return chosen
  // After a reload there is still what the session had.
  const from = now ?? (await $.store.get(KEPT).catch(() => undefined))
  if (!isKnown) put(chosenFrom(from), [])

  return chosen
}
/** Has the drawing and the window know of it, unless they do. */
async function tell($: EngineInterface): Promise<void> {
  const now = await read($, choices)
  // Read as it is written, so whichever write lands last holds the latest.
  if (!isSame(now ?? {}, chosen)) await update($, choices, () => chosen)
}

/** Tries at writing them while other sessions do the same. */
const TRIES = 20
let isPutting = false
/** Puts away for all sessions what isn't yet. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  if (isPutting) return
  isPutting = true
  try {
    for (let tries = 0; unkept.length > 0 && tries < TRIES; tries++) {
      const now = unkept
      // Changed as they are now, and only written if they still are: another session may have ticked something else.
      const { value, version } = await $.store.get(KEPT, { isVersioned: true })
      const next = now.reduce((all, pick) => pick(all), chosenFrom(value))
      const { isSet } = await $.store.set(KEPT, next, { ifVersion: version })
      if (!isSet) continue
      turns += 1
      put(next, unkept.slice(now.length))
    }
  } finally {
    isPutting = false
    await tell($).catch(() => undefined)
  }
}

/** Has him do so from now on: here at once, and in the other sessions from their next message. */
export async function choose($: EngineInterface, pick: Pick): Promise<void> {
  await chosenNow($)
  put(kept, [...unkept, pick])
  await tell($).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** Takes over what was last picked, in this session or another. If there is no telling, it stays as it is. */
export async function lookAtChoices($: EngineInterface): Promise<void> {
  // After a reload there is still what the session had, and that counts until the store has answered.
  if (!isKnown) await chosenNow($)
  void putAway($).catch(() => undefined)
  const before = turns
  const value = await $.store.get(KEPT)
  // Something put away meanwhile is newer than what was looked up.
  if (turns === before) put(chosenFrom(value), unkept)
  await tell($)
}
