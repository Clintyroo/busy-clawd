import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import type { Material } from '../types'

/**
 * What he is to be made of in a terminal, which is picked in his wardrobe there. `auto` is whatever goes with the terminal,
 * which `terminal.ts` knows. It is kept the same way as whether he always moves. It was a `userConfig` once, but then whoever
 * installed him was told that something was not set yet, and to change it loaded him afresh.
 */
export const MATERIALS = [
  ['auto', 'Auto'],
  ['blocks', 'Blocks'],
  ['quarters', 'Quarters'],
] as const
/** Until it has been looked up here, there is nothing. */
export const style = atom({ plugin: 'busy-clawd', key: 'style' } as const, null as Material | null)
const KEPT = 'style'

/** Which it is, whatever was kept or sent. */
export const materialFrom = (kept: unknown): Material => MATERIALS.find(([id]) => id === kept)?.[0] ?? 'auto'

/** What was picked here and is not in the store yet, and how many times anything was. */
let unkept: Material | undefined
let picks = 0
/** Which it was when it was last picked or looked up here. Another conversation has it no more, but it is still true. */
let latest: Material | undefined

/** Puts it away for all sessions. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  const which = unkept
  if (which === undefined) return
  await $.store.set(KEPT, which)
  if (unkept === which) unkept = undefined
}
/** Has him be made of this from now on: here at once, and in the other sessions from their next message. */
export async function keepMaterial($: EngineInterface, which: Material): Promise<void> {
  picks += 1
  latest = unkept = materialFrom(which)
  await update($, style, () => materialFrom(which)).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** Which it is now. The store is only waited for if nobody has asked it yet, so that he doesn't turn up as one and go on as the other. */
export async function materialNow($: EngineInterface): Promise<Material> {
  // Read whatever is known here, or a drawing that goes by it wouldn't hear when it changes.
  const now = await read($, style)

  return latest ?? materialFrom(now ?? (await $.store.get(KEPT).catch(() => undefined)))
}
/** Takes over what was last picked, in this session or another. If there is no telling, it stays as it is. */
export async function lookAtMaterial($: EngineInterface): Promise<void> {
  const before = picks
  await putAway($)
  const which = materialFrom(await $.store.get(KEPT))
  // Something picked meanwhile is newer than what was looked up.
  if (picks !== before) return
  latest = which
  if ((await read($, style)) !== which) await update($, style, now => (picks === before ? which : now))
}
