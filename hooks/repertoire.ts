// Everything he can do, by the kind of moment it is for. Each kind is a list, and to teach him something new is to add it to
// one: it is then in the window with a tick beside it, and takes its turn with the others.

/**
 * One of the things he can do at such a moment. `id` is what people's choices are kept by, so it never changes and is never
 * used again for something else; `name` is what the window calls it, and may. With `isExtra` it waits to be ticked. `share` is
 * how often it comes up beside the others, which have 1.
 */
export type Turn = { id: string; name: string; isExtra?: boolean; share?: number }
/** A kind of moment. With `mayBeNone` he does nothing special if nothing is ticked, and otherwise one always stays ticked. */
export type Kind<T extends Turn = Turn> = { id: string; title: string; when: string; turns: readonly T[]; mayBeNone?: boolean }
/**
 * What someone ticked or unticked, and only that: whatever isn't in here is as it comes. So something new is there for
 * everyone, whatever they chose before it was.
 */
export type Chosen = Readonly<Record<string, boolean>>

const keyOf = (kind: Kind, turn: Turn): string => `${kind.id}/${turn.id}`
export const isTicked = (kind: Kind, turn: Turn, chosen: Chosen): boolean => chosen[keyOf(kind, turn)] ?? turn.isExtra !== true
export const tickedOf = <T extends Turn>(kind: Kind<T>, chosen: Chosen): readonly T[] => kind.turns.filter(turn => isTicked(kind, turn, chosen))

/** The same choices with this one the other way round, or as they were if it is the last one that has to stay. */
export const tick = (kind: Kind, turn: Turn, chosen: Chosen): Chosen => {
  const isOn = !isTicked(kind, turn, chosen)
  if (!isOn && kind.mayBeNone !== true && tickedOf(kind, chosen).length === 1) return chosen
  const { [keyOf(kind, turn)]: _, ...others } = chosen

  return isOn === (turn.isExtra !== true) ? others : { ...others, [keyOf(kind, turn)]: isOn }
}
/** The same choices with only this one ticked. */
export const tickOnly = (kind: Kind, turn: Turn, chosen: Chosen): Chosen =>
  kind.turns.reduce((all, one) => (isTicked(kind, one, all) === (one.id === turn.id) ? all : { ...all, [keyOf(kind, one)]: one.id === turn.id }), chosen)

/**
 * What he does this time: any of those that are ticked, but not the one from last time if there is another, so that two of
 * them take turns. `can` says which are possible just now. If none of the ticked ones is, he does the first that is, unless he
 * may do nothing.
 */
export const pick = <T extends Turn>(kind: Kind<T>, chosen: Chosen, last?: string, can: (turn: T) => boolean = () => true, random: () => number = Math.random): T | undefined => {
  const able = kind.turns.filter(can)
  const ticked = able.filter(turn => isTicked(kind, turn, chosen))
  if (ticked.length === 0) return kind.mayBeNone === true ? undefined : (able.find(turn => turn.isExtra !== true) ?? able[0])
  const others = ticked.filter(({ id }) => id !== last)
  const from = others.length > 0 ? others : ticked
  let at = random() * from.reduce((sum, { share = 1 }) => sum + share, 0)

  return from.find(({ share = 1 }) => (at -= share) < 0) ?? from[from.length - 1]
}

/** Choices as they were kept, whatever else may be in there. Those for something this version doesn't have stay as they are. */
export const chosenFrom = (kept: unknown): Chosen =>
  typeof kept === 'object' && kept !== null && !Array.isArray(kept)
    ? Object.fromEntries(Object.entries(kept).filter((one): one is [string, boolean] => typeof one[1] === 'boolean').slice(0, 500))
    : {}
