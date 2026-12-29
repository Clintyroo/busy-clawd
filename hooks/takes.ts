import { draw, hearAll, play } from './clawd'
import type { Told } from './clawd'
import { filmOf, heldOf } from './film'
import type { View } from './film'
import { begin, FRAME_MS, FRAMES_PER_TICK } from './motion'
import type { Live } from './motion'
import { HEIGHT, HELPER_WIDTH, WIDTH } from './scenes'
import type { Part } from './scenes'
import { everyoneFrom } from './wardrobe'

/**
 * VS Code's chat panel can't draw him live, but it does show a picture that plays. So there he is filmed: what he does in the next
 * while is played ahead, just as it goes where he is drawn live, and `film.ts` makes one picture of it. Each take goes on from the last.
 */

/** How long a take is at most, in frames, and how many different pictures there may be in it: with more it is too large, and plays less smoothly. */
const LONGEST = 600
const MOST_PICTURES = 60
/** After so many frames without anything new he stands still. VS Code paints whatever plays about thirty times a second, so until he moves again he is a picture that doesn't. */
const STANDS = 30

/** What he is filmed with: what any drawing of him is given, and how many helpers there is room for. */
type Cast = Told & { room: number }
/** A film of him, from when on it plays and for how many milliseconds, and how he was at each tick of it, with how it leaves him at last. */
type Take = { key: string; source: string; since: number; lasts: number; states: readonly Live[] }

/** How many films there were so far. */
let takes = 0
const shoot = (live: Live, { room, moves }: Cast): Pick<Take, 'source' | 'lasts' | 'states'> => {
  const frames: (readonly Part[])[] = []
  const states: Live[] = []
  const pictures = new Set<string>()
  let last = ''
  let same = 0
  while (frames.length < LONGEST && pictures.size < MOST_PICTURES) {
    const part = frames.length % FRAMES_PER_TICK
    live.now += FRAME_MS
    play(live, part, room, { isStill: false, isSeen: true })
    if (part === 0) states.push(structuredClone(live))
    const parts = draw(live, { room }, false)
    const picture = JSON.stringify(parts)
    same = picture === last ? same + 1 : 0
    // He stood still all along, and now he moves: the next take begins with that.
    if (same === 0 && pictures.size === 1 && frames.length > STANDS) break
    last = picture
    pictures.add(picture)
    frames.push(parts)
    if (pictures.size > 1 && same >= STANDS) break
  }
  // For whoever asked for less motion, who only ever sees this one.
  const still = draw(live, { room }, true)
  const view: View = [0, 0, WIDTH + room * HELPER_WIDTH, HEIGHT]
  const { plays, always } =
    pictures.size === 1 ? heldOf(frames[0] ?? still, still, view) : filmOf(at => frames[at] ?? still, { moments: [...frames.keys()], rests: 0, still: -1, pace: 1000 / FRAME_MS, take: (takes += 1) }, view)

  return { source: moves === true ? always : plays, lasts: frames.length * FRAME_MS, states: [...states, live] }
}

let take: Take | undefined
/** How he is at this moment of a take, or at the end of it once it is over. */
const stateAt = ({ since, states }: Take, now: number): Live | undefined => states[Math.min(states.length - 1, Math.max(0, Math.floor((now - since) / (FRAME_MS * FRAMES_PER_TICK))))]

/**
 * The film to show now, and in how many milliseconds the next one is due. Until then it stays the same one as long as he is told
 * nothing new, or it would begin again, unless the computer's clock was set back. If he is told something, he goes on from where he is to be seen just then.
 */
export const filmFor = (cast: Cast, now: number, arrives?: number): { source: string; due: number } => {
  const key = JSON.stringify(cast)
  if (take === undefined || take.key !== key || now < take.since || now >= take.since + take.lasts) {
    const { room: _, moves: __, own: ___, everyone, most, chosen, dials, ...doing } = cast
    const live = (take && stateAt(take, now)) ?? begin(doing, everyoneFrom(everyone), arrives, most, chosen, now, dials)
    live.now = now
    hearAll(live, doing, cast)
    take = { ...shoot(live, cast), key, since: now }
  }

  return { source: take.source, due: take.since + take.lasts - now }
}
