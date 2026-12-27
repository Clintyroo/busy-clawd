import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import { MOST_HELPERS } from './pixels'

/**
 * How many minis may stand beside him, which is picked in his wardrobe. A session has it in `$.state`, so that it counts at
 * once, and all sessions share it in `$.store`, as they do with what everyone wears. It is no `userConfig` of the plugin:
 * changing one of those loads him afresh, and then he forgets what he is at and swaps all his minis for new ones.
 */
export const COMPANY = [
  [MOST_HELPERS, 'Up to five'],
  [1, 'One'],
  [0, 'None'],
] as const
/** Until it has been looked up here, there is nothing. */
export const company = atom({ plugin: 'busy-clawd', key: 'company' } as const, null as number | null)
const KEPT = 'company'

/** How many there may be, whatever was kept or sent: as many as fit, unless it is one of the others. */
export const companyFrom = (kept: unknown): number => COMPANY.find(([many]) => many === kept)?.[0] ?? MOST_HELPERS

/** What was picked here and is not in the store yet, and how many times anything was. */
let unkept: number | undefined
let picks = 0

/** Puts it away for all sessions. If it can't, the next message tries again. */
async function putAway($: EngineInterface): Promise<void> {
  const many = unkept
  if (many === undefined) return
  await $.store.set(KEPT, many)
  if (unkept === many) unkept = undefined
}
/** Has him keep this many beside him from now on: here at once, and in the other sessions from their next message. */
export async function keepCompany($: EngineInterface, many: number): Promise<void> {
  picks += 1
  unkept = companyFrom(many)
  await update($, company, () => companyFrom(many)).catch(() => undefined)
  void putAway($).catch(() => undefined)
}
/** How many there may be now. Nothing waits for the store to say. */
export async function companyNow($: EngineInterface): Promise<number> {
  return companyFrom(await read($, company))
}
/** Takes over what was last picked, in this session or another. If there is no telling, it stays as it is. */
export async function lookAtCompany($: EngineInterface): Promise<void> {
  if (unkept !== undefined) {
    // `/clear` takes it out of `$.state`, and until it is in the store only he knows of it.
    if ((await read($, company)) !== unkept) await update($, company, latest => unkept ?? latest)
    return putAway($)
  }
  const before = picks
  const many = companyFrom(await $.store.get(KEPT))
  // Something picked meanwhile is newer than what was looked up.
  if (picks === before && (await read($, company)) !== many) await update($, company, latest => (picks === before ? many : latest))
}
