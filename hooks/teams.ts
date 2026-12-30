import type { Look } from '../types'
import { CREWS } from './crews'
import type { Crew } from './crews'
import { isFromFile, isOurs, isOwn, ourId, ownId, packIn } from './format'
import type { Member, Team } from './format'
import { WARDROBE } from './wardrobe'

/**
 * Teams that somebody put together in a file: him and his minis, each by the name of a costume or of single things. They stand with
 * the built-in ones, and so they are picked, kept and scheduled like those. The things have to hang there before a team is put together.
 */
const SLOTS = ['hat', 'clothes', 'accessory'] as const
type Slot = (typeof SLOTS)[number]

/**
 * What a costume may be known by that a team calls by the name of its file: one from the same pack, unless the name of another stands
 * before it, as in `space/robot`. That may also be a pack that came with him, but somebody's own goes first. A team that came with him wears nothing of theirs.
 */
const filesOf = (name: string, team: string): string[] => {
  const [file = '', other] = name.split('/').reverse()
  if (isOurs(team)) return [ourId(file, other ?? packIn(team))]

  return other === undefined ? [ownId(file, packIn(team))] : [ownId(file, other), ourId(file, other)]
}
/** Only the letters and digits of it, as nobody types the curly mark in “Chef’s hat”. */
const bare = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
/** A single thing by the name of a file, or by what the wardrobe calls it. */
const thingBy = (slot: Slot, name: string, team: string): string | undefined => {
  const rack: Readonly<Record<string, { name: string }>> = WARDROBE[slot]

  return filesOf(name, team).find(id => Object.hasOwn(rack, id)) ?? Object.entries(rack).find(([id, one]) => !isFromFile(id) && (bare(one.name) === bare(name) || id === name))?.[0]
}
const CALLED: Readonly<Record<Slot, string>> = { hat: 'no hat', clothes: 'no clothes', accessory: 'no accessory' }
/** What someone in a team has on, and what of it isn't there. */
const lookFor = (member: Member, team: string): { look: Look; missing: string[] } => {
  if (typeof member === 'string') {
    const [parts = []] = filesOf(member, team).map(id => SLOTS.flatMap(slot => (Object.hasOwn(WARDROBE[slot], id) ? [[slot, id]] : []))).filter(({ length }) => length > 0)

    return { look: Object.fromEntries(parts), missing: parts.length > 0 ? [] : [`there is no costume “${member}”`] }
  }
  const found = SLOTS.map(slot => ({ slot, name: member[slot], id: member[slot] === undefined ? undefined : thingBy(slot, member[slot], team) }))

  return {
    look: Object.fromEntries(found.flatMap(({ slot, id }) => (id === undefined ? [] : [[slot, id]]))),
    missing: found.flatMap(({ slot, name, id }) => (name === undefined || id !== undefined ? [] : [`there is ${CALLED[slot]} “${name}”`])),
  }
}

/** Has these stand with the teams, instead of whichever of somebody's stood there before, or of whatever else `isMade` says. Whoever is to wear something that isn't there has nothing on instead. */
export const gather = (teams: Readonly<Record<string, Team>>, isMade = isOwn): { teams: Readonly<Record<string, Crew>>; missing: readonly { id: string; says: string }[] } => {
  Object.keys(CREWS).filter(isMade).forEach(id => delete CREWS[id])
  const missing: { id: string; says: string }[] = []
  const all = Object.entries(teams).map(([id, { name, him, minis }]): [string, Crew] => {
    const dress = (member: Member, who: string): Look => {
      const { look, missing: its } = lookFor(member, id)
      its.forEach(says => missing.push({ id, says: `${says}, so ${who} ${Object.keys(look).length === 0 ? 'has nothing on' : 'goes without'}` }))
      return look
    }
    const his = dress(him, 'he')
    const looks = minis.map((mini, i) => dress(mini, `mini ${i + 1}`))
    // With fewer than five of them they take turns.
    const at = (i: number): Look => looks[i % looks.length] ?? {}

    return [id, { name, him: his, minis: [at(0), at(1), at(2), at(3), at(4)] }]
  })
  all.forEach(([id, crew]) => (CREWS[id] = crew))

  return { teams: Object.fromEntries(all), missing }
}
/** For Claude, which can't see the wardrobe: what there is in a slot that something was missing for. */
export const namesFor = (says: readonly string[]): string[] =>
  SLOTS.filter(slot => says.some(one => one.includes(CALLED[slot]))).map(slot => `For “${slot}” there are: ${[...new Set(Object.entries(WARDROBE[slot]).map(([id, { name }]) => (isFromFile(id) ? id.slice(id.indexOf(':') + 1) : name)))].join(', ')}.`)
