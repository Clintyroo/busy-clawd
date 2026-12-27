import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Movement } from '../types'

/**
 * Whether he moves although less motion was asked for, which is picked in his wardrobe. Some have animations turned off on
 * their computer for other reasons, and would still like to see him move. Nobody gets that without picking it. It is kept
 * the same way as how many minis he may have beside him.
 */
export const MOVEMENT = [
  ['system', 'Follow the system'],
  ['always', 'Always'],
] as const
/** Until it has been looked up here, there is nothing. */
export const movement = atom({ plugin: 'busy-clawd', key: 'movement' } as const, null as Movement | null)
const KEPT = 'movement'

/** Which it is, whatever was kept or sent: only this one word has him move. */
export const movementFrom = (kept: unknown): Movement => (kept === 'always' ? 'always' : 'system')

/** What was picked here and is not in the store yet, and how many times anything was. */
let unkept: Movement | undefined
let picks = 0
/** Which it was when it was last picked or looked up here. Another conversation has it no more, but it is still true. */
let latest: Movement | undefined

/** Puts it away for all sessions. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  const which = unkept
  if (which === undefined) return
  await $.store.set(KEPT, which)
  if (unkept === which) unkept = undefined
}
/** Has him always move, or do as the system says, from now on: here at once, and in the other sessions from their next message. */
export async function keepMovement($: EngineInterface, which: Movement): Promise<void> {
  picks += 1
  latest = unkept = movementFrom(which)
  await update($, movement, () => movementFrom(which)).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/**
 * Which it is now. As with what they wear, the store is waited for if nobody has asked it yet, and never after that: he
 * turns up as he is first drawn, and held still for only a moment he would simply be there.
 */
export async function movementNow($: EngineInterface): Promise<Movement> {
  // Read whatever is known here, or a drawing that goes by it wouldn't hear when it changes.
  const now = await read($, movement)

  return latest ?? movementFrom(now ?? (await $.store.get(KEPT).catch(() => undefined)))
}
/** Takes over what was last picked, in this session or another. If there is no telling, it stays as it is. */
export async function lookAtMovement($: EngineInterface): Promise<void> {
  const before = picks
  await putAway($)
  const which = movementFrom(await $.store.get(KEPT))
  // Something picked meanwhile is newer than what was looked up.
  if (picks !== before) return
  latest = which
  if ((await read($, movement)) !== which) await update($, movement, now => (picks === before ? which : now))
}
