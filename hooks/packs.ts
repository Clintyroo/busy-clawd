import { CREWS } from './crews'
import { isOurs, isOwn, packIn } from './format'
import { OUR_PACKS } from './ourpacks'
import type { Look } from '../types'

/**
 * The packs that his wardrobe is sorted into. What he always had is in two of them: Basic has the teams that most people will want and
 * everything those wear, and Extra has all the rest. After those come the packs that came with this copy of him as files, and then the
 * folders that somebody has among their costumes, by their names.
 */
export type Pack = { id: string; name: string }
const [BASIC, EXTRA] = [{ id: 'basic', name: 'Basic' }, { id: 'extra', name: 'Extra' }] as const
export const HIS: readonly Pack[] = [BASIC, EXTRA]
const BASIC_TEAMS: readonly string[] = ['gentlemen', 'builders', 'business', 'hospital', 'kitchen', 'pirates', 'court']

/** A folder of somebody's own, so that one may be called Basic as well. */
export const ownPack = (folder: string): string => `own:${folder}`
/** One that came with this copy of him. */
const ourPack = (folder: string): string => `ours:${folder}`
/** The folder of somebody's own that a pack is, or `null` for one that he comes with. */
export const folderOf = (pack: string): string | null => (pack.startsWith(ownPack('')) ? pack.slice(ownPack('').length) : null)

/** Whether somebody has a folder of their own by the name of a pack that came with him. Theirs is shown then, and this one isn't, or there would be two of everything. It hangs there all the same, for whoever has something from it on. */
const isReplaced = (pack: string, own: readonly Pack[]): boolean => own.some(({ id }) => ourPack(id) === pack)
/** The packs that came with this copy of him, beside those of somebody's own. */
export const broughtBeside = (own: readonly Pack[]): readonly Pack[] => Object.entries(OUR_PACKS).flatMap(([folder, { name }]) => (isReplaced(ourPack(folder), own) ? [] : [{ id: ourPack(folder), name }]))
/** Whether a team is offered beside the packs of somebody's own. */
export const isOffered = (team: string, own: readonly Pack[]): boolean => !isReplaced(packOfTeam(team), own)

type Slot = keyof Look
const SLOTS = ['hat', 'clothes', 'accessory'] as const
let basics: ReadonlySet<string> | undefined
/** All that somebody in one of the basic teams has on. */
const basicThings = (): ReadonlySet<string> =>
  (basics ??= new Set(BASIC_TEAMS.flatMap(id => (CREWS[id] === undefined ? [] : [CREWS[id].him, ...CREWS[id].minis])).flatMap(look => SLOTS.map(slot => `${slot}/${look[slot]}`))))
const hisOr = (id: string, isBasic: boolean): string => (isOwn(id) ? ownPack(packIn(id)) : isOurs(id) ? ourPack(packIn(id)) : isBasic ? BASIC.id : EXTRA.id)
export const packOfTeam = (id: string): string => hisOr(id, BASIC_TEAMS.includes(id))
export const packOfThing = (slot: Slot, id: string): string => hisOr(id, basicThings().has(`${slot}/${id}`))
