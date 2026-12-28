import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Dials } from '../types'
import { dialsFrom, nextTo, withTurned } from './dials'
import type { DialId, Turned } from './dials'
import { holds, keeper } from './keeper'
import type { Access } from './keeper'

/**
 * What was picked of all that is in `dials.ts`. Only what differs from how he comes is kept, so whoever never picked anything has
 * nothing there. Two sessions may each turn another one at the same time.
 */
const dials = atom({ plugin: 'busy-clawd', key: 'dials' } as const, null as Dials | null)
const kept = keeper<Dials, Turned>({ from: dialsFrom, merge: withTurned })
function held($: EngineInterface): Access<Dials, Turned> {
  return holds<Dials, Turned>($, 'dials', () => read($, dials), latest => update($, dials, latest))
}

/** What they are set to, as far as he knows by now, for where nothing can be waited for. */
export const dialsHere = (): Dials => kept.known().now
/** The same for a drawing, which waits for the store the first time. */
export async function dialsNow($: EngineInterface): Promise<Dials> {
  return kept.now(held($))
}
/** Turns one of them a step from where it is by then. At its end it stays there. */
export async function turn($: EngineInterface, id: DialId, by: -1 | 1): Promise<void> {
  const next = nextTo(id, await dialsNow($), by)
  if (next !== undefined) await kept.keep(held($), { [id]: next })
}
/** Has all of them as they came. */
export async function turnBack($: EngineInterface): Promise<void> {
  if (Object.keys(await dialsNow($)).length > 0) await kept.keep(held($), null)
}
export async function lookAtDials($: EngineInterface): Promise<void> {
  await kept.lookAgain(held($))
}
