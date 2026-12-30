import { isOurs, ourId } from './format'
import type { Team } from './format'
import { OUR_PACKS } from './ourpacks'
import { hangUp } from './tailor'

/**
 * The packs that come with this copy of him: the folders in `costumes/`, which `tools/packs.mjs` made part of his code. They are files
 * like those somebody makes, and are cut and sewn like those, but nobody's own. Both his hooks and his drawing load this, each by itself.
 */
type Pack = (typeof OUR_PACKS)[string]
const all = <T>(what: (pack: Pack) => Readonly<Record<string, T>>): Readonly<Record<string, T>> =>
  Object.fromEntries(Object.entries(OUR_PACKS).flatMap(([folder, pack]) => Object.entries(what(pack)).map(([file, one]) => [ourId(file, folder), one])))

/** The teams in them. Whoever wants those has to put them together. */
export const TEAMS: Readonly<Record<string, Team>> = all(({ teams }) => teams)
hangUp(all(({ costumes }) => costumes), isOurs)
