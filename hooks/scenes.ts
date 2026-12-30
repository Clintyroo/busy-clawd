import { arrive } from './arrivals'
import { atTheBar } from './bar'
import type { Act, Cut, Look, ScreenAct } from '../types'
import { callDrops, compacting, facing, gaveOut, goesOff, goodnight, leftOn, nightcap, NOTICED, ROUND, shield, SHIELD_IS_UP, signal, signalRest, TRY, trying } from './cases'
import type { LeftOn, Press } from './cases'
import { BESIDE_HIM, FALLS, lettingGo } from './held'
import { him, IDLES, isIn, turnedFace, turning } from './idles'
import { attends, flying, heldPage, hisFace, holdsAt, isHolding, stage } from './mail'
import type { Known, Place, Plane, Reading, Show, Staged } from './mail'
import { miniLegs, ownHat, worn } from './minis'
import { flopped, napping, ON_BIG, ON_LAPTOP, ON_SMALL, onGiant, OVER_LID, STILL_PAGE, zeds } from './nap'
import type { Bed, Desk } from './nap'
import { BLUE, body, CLAY, clicked, dressed, ease, eyes, GOLD, GRAY, GREEN, HAND, hand, HEIGHT, HELPER_WIDTH, INK, INSET, keys, largeness, LEFT, legs, LINE, miniEyes, MINT, MOST_HELPERS, paint, PALE, PAPER, pick, put, r, RED, stamp, stub, times, WIDTH, within } from './pixels'
import type { Look as Eyes, Part } from './pixels'
import type { Kind, Turn } from './repertoire'
import { sillyAt, thought } from './thoughts'
import type { Daft } from './thoughts'
import { tinyAt } from './tiny'
import type { Tiny } from './tiny'
import { clock } from './spent'
import { swarmScreen } from './swarm'
import type { Swarm } from './swarm'
import type { Clock } from './spent'
import { atLock, beside, blueprint, isTryingKey, padlock, redLine } from './trials'
import type { Trying } from './trials'
import { dress, sew } from './wardrobe'
import { attendsTo, holdNote, standsWith, stick } from './note'
import type { Note } from './note'
import { looksAt, phone } from './phone'
import { atMouse, gripAt, isTypingAt, mouseRest, mouseScreen, movedTo, withoutHim } from './mouse'
import type { Grip } from './mouse'

export { HEIGHT, HELPER_WIDTH, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './pixels'
export type { Part } from './pixels'
/**
 * Everything there is to see him at. Out of usage there are four: `spent` with his nightcap and cocoa, `nap` on the keyboard
 * of his computer, `flop` on the message box, and `bar`.
 */
export type Scene = Act | 'sleep' | 'nap' | 'flop' | 'bar'

// ---- What the screens show ----

type Screen = (x: number, y: number, w: number, h: number, t: number, crew: Crew, pause?: number, way?: number, red?: Red) => void
/** The commands on a terminal that failed, each by its round, and how far across the last one's red line has got, from 0 to 1. */
type Red = { rounds: readonly number[]; by: number }

const rowsIn = (h: number): number => Math.floor((h - 1) / 4)

const BLACK = '#0c0c0c'
const TERM_GREEN = '#5fd38a'
const TERM_GRAY = '#8b9691'
/** How long each word is, line by line. */
type Lines = readonly [readonly number[], ...(readonly number[])[]]
const COMMANDS: Lines = [[3, 4, 6], [4, 2, 7], [3, 3, 3, 5], [5, 8]]
const OUTPUT: Lines = [[4, 7, 3, 6], [2, 5, 9, 4], [6, 3, 5], [3, 8, 2, 7], [5, 4, 4, 8], [2, 11, 3], [7, 5, 6]]

/** A line of words, cut where the room ends; the first in its own color. Answers where the next would start. */
const words = (x: number, y: number, room: number, lengths: readonly number[], first: string, rest: string): number => {
  let at = 0
  lengths.forEach((length, i) => {
    if (at < room) r(x + at, y, Math.min(length, room - at), 2, i === 0 ? first : rest)
    at += length + 1
  })

  return x + Math.max(0, Math.min(at, room))
}
/** The `>` a command is typed after. */
const prompt = (x: number, y: number): void => {
  // Drawn coarsely its three pixels would run into the lines above and below.
  if (paint.isCoarse) return r(x, y, 2, 2, TERM_GREEN)
  r(x, y - 1, 1, 1, TERM_GREEN)
  r(x + 1, y, 1, 1, TERM_GREEN)
  r(x, y + 1, 1, 1, TERM_GREEN)
}

/** One line of a batch that he presses into one, at the very top: a command, and what it printed. */
const batchLine = (n: number, line: number, x: number, room: number): void => {
  if (line > 0) return void words(x, 0, room, pick(OUTPUT, n * 3 + line), line === 3 ? TERM_GREEN : (n + line) % 3 === 0 ? GOLD : TERM_GRAY, TERM_GRAY)
  prompt(x, 1)
  words(x + 4, 0, room - 4, pick(COMMANDS, n), PAPER, PAPER)
}

/**
 * An agent at work beside him: its number, how long it has been there, where it stands, and how long ago it finished,
 * or how it was `cut` short instead.
 * On the move, `drop` is how far down it is behind the message box and `stride` which feet are up. `reads` is there while
 * it has a message, which comes before anything else. `look` is which of the five looks it goes by, and `wears` what it has on.
 */
export type Helper = { look?: number; wears?: Look; id: number; age: number; place: number; leaving?: number; cut?: Cut; isHidden?: boolean; drop?: number; stride?: number; isBlinking?: boolean; reads?: Reading }
const HATS = [GOLD, GREEN, BLUE, RED, '#ee8fb4', MINT, '#a89af0', PALE] as const
const hatOf = (id: number): string => pick(HATS, id)
/** What an agent is told by: its color, and what its mini has on. */
const knownBy = ({ helpers }: Crew, id: number): Known => ({ color: hatOf(id), worn: worn(helpers.find(one => one.id === id)?.wears) })
/** Whether its work has already come to nothing. When several do at once, some only get to it a moment later. */
const isCut = ({ cut, leaving = -1, reads }: Pick<Helper, 'cut' | 'leaving' | 'reads'>): boolean => cut !== undefined && leaving >= 0 && reads === undefined

/** Whether a waiting cursor is showing. */
const isLit = (t: number): boolean => t % 10 < 6

/**
 * A page of lines that never ends. `first` is the line at its top, and `short` how many pixels it still has to scroll
 * to get there, so it moves on to the next lines instead of starting over.
 */
const page = (x: number, y: number, w: number, rows: number, first: number, short: number, line: (i: number, top: number) => void): void =>
  within(x, y + 1, x + w, y + 1 + rows * 4, () =>
    times(rows + 1, j => {
      const i = first - Math.ceil(short / 4) + j
      line(i, y + 2 + (i - first) * 4 + short)
    }))
/** One look of a line giving way to the next, from left to right. `by` is how far across that has got, from 0 to 1. */
const sweep = (x: number, y: number, w: number, by: number, before: () => void, after: () => void): void => {
  const edge = x + Math.round(w * Math.max(0, Math.min(1, by)))
  within(x, y, edge, y + 4, after)
  within(edge, y, x + w, y + 4, before)
}

/** What a screen can show: what he does there, a shield, or the page his face holds a key down on. The last two are being tried out: the plan that Claude makes, and a padlock. */
export type Page = ScreenAct | 'shield' | 'zeds' | 'plan' | 'lock'
/** The last line that the first command prints on a terminal. Each round has five more. */
const LAST_LINE = 44
const SCREENS: Record<ScreenAct, Screen> = {
  /** A terminal: a command is typed at the prompt, then its output prints line by line. */
  command(x, y, w, h, t, _, pause, __, red) {
    r(x, y, w, h, BLACK)
    const rows = rowsIn(h)
    const p = t % 60
    const isTyping = p < 32
    // Each round adds five lines: the command, then four of output once Enter is pressed.
    const last = Math.floor(t / 60) * 5 + (isTyping ? 1 : 1 + Math.min(4, Math.floor((p - 32) / 4))) + 40

    times(rows, j => {
      const i = last - rows + j
      const top = y + 2 + j * 4
      const room = w - 4

      if (i % 5 !== 0) return words(x + 2, top, room, pick(OUTPUT, i), i % 5 === 4 ? TERM_GREEN : i % 3 === 0 ? GOLD : TERM_GRAY, TERM_GRAY)
      const isNow = i === last - 1
      const typed = isNow && isTyping ? Math.floor(p * 0.75) : room - 4
      prompt(x + 2, top)
      const end = words(x + 6, top, Math.min(room - 7, typed), pick(COMMANDS, i / 5), PAPER, PAPER)
      if (isNow && (pause === undefined ? p < 26 || p % 6 < 3 : isLit(pause))) r(typed > 0 ? end + 1 : end, top - 1, 2, 3, TERM_GREEN)
    })
    // The last line of one that failed, wherever that has got to.
    red?.rounds.forEach((round, i) => {
      const j = rows - last + round * 5 + LAST_LINE
      if (j >= 0 && j < rows) redLine(x, y + 2 + j * 4, w, i === red.rounds.length - 1 ? red.by : 1)
    })
  },
  /** A page filling with lines of writing. */
  reply(x, y, w, h, t, _, pause) {
    r(x, y, w, h, PAPER)
    const rows = rowsIn(h)
    const p = t % 12
    const last = Math.floor(t / 12) + 1 + rows * 5

    times(rows, j => {
      const i = last - rows + j
      const isNow = j === rows - 1
      const length = pick([0.5, 1, 0.9, 1, 0.6], i) * (w - 5)
      const typed = isNow ? Math.min(length, ((p + 1) * length) / 9) : length
      r(x + 2, y + 2 + j * 4, typed, 2, i % 5 === 0 ? CLAY : LINE)
      if (isNow && (pause === undefined || isLit(pause))) r(x + 3 + typed, y + 2 + j * 4, 1, 2, INK)
    })
  },
  /** An editor: one line is struck out and a new one typed in its place, then the next, on down an endless file. */
  code(x, y, w, h, t, _, pause) {
    r(x, y, w, h, '#26343c')
    const rows = rowsIn(h)
    const edits = Math.max(1, rows - 2)
    const round = Math.floor(t / 56)
    const p = t % 56
    // Once he has changed a line in every row, the file scrolls on to the next few.
    const first = round - (round % edits)
    const short = round > 0 && round === first ? Math.round(edits * 4 * Math.max(0, 1 - p / 5)) : 0

    page(x, y, w, rows, first, short, (i, top) => {
      const indent = pick([0, 3, 3, 6, 6, 3, 0, 3], i)
      const length = (w - 5 - indent) * pick([0.6, 0.8, 0.5, 0.75, 0.9, 0.6, 0.4, 0.8], i)
      const plain = (long: number): void => {
        r(x + 2 + indent, top, long * 0.35, 2, pick([BLUE, GOLD, MINT], i))
        r(x + 3 + indent + long * 0.35, top, long * 0.6, 2, PALE)
      }
      const marked = (long: number, back: string, ink: string): void => {
        r(x + 1, top - 1, w - 2, 4, back)
        r(x + 2 + indent, top, long, 2, ink)
      }
      const change = (by: number, before: () => void, after: () => void): void => sweep(x + 1, top - 1, w - 2, by, before, after)
      // A changed line keeps the length it was given.
      const rewritten = (): void => plain((length * 1.1 - 1) / 0.95)
      const struck = (): void => marked(length * Math.min(1, (23 - p) / 7), '#5a2a2e', '#e0676f')
      const typed = Math.max(0, Math.min(length * 1.1, (p - 23) * 1.2))

      if (i > round + 1 || i < 1) return plain(length)
      if (i <= round) return rewritten()
      if (p < 23) return change((p - 4) / 3, () => plain(length), struck)
      change(p < 50 ? (p - 22) / 3 : (55 - p) / 3, p < 50 ? struck : rewritten, () => marked(typed, '#1f4a3a', MINT))
      if (pause === undefined ? p < 46 : isLit(pause)) r(x + 3 + indent + typed, top, 1, 2, PAPER)
    })
  },
  /** A page being read, one highlighted line at a time. From its last line it scrolls on, until that line is the first. */
  read(x, y, w, h, t) {
    r(x, y, w, h, PAPER)
    const rows = rowsIn(h)
    const most = Math.max(1, rows - 1)
    const now = Math.floor(t / 7)
    const first = now - (now % most)
    const short = now > 0 && now === first ? Math.round(most * 4 * (1 - (t % 7) / 6)) : 0

    page(x, y, w, rows, first, short, (i, top) => {
      if (i === now) r(x + 1, top - 1, w - 2, 4, GOLD)
      if (i !== now || !paint.isCoarse) r(x + 2, top, pick([0.9, 1, 0.7, 0.95, 0.5, 1, 0.8], i) * (w - 5), 2, i === now ? INK : LINE)
    })
  },
  /** A browser: an address bar, then a page that loads, and scrolls on to more that loads. */
  web(x, y, w, h, t) {
    const p = t % 60
    const round = Math.floor(t / 60)
    const rows = rowsIn(h - 14)
    const tall = h - 5
    const short = round > 0 ? Math.round(tall * Math.max(0, 1 - p / 9)) : 0
    const part = (top: number, n: number, loaded: number): void => {
      // Its picture comes down the first time, and after that rides in with the scrolling.
      within(x, top, x + w, top + 6 + (n > 0 ? 7 : Math.max(0, Math.min(7, (loaded - 8) * 2.4))), () => {
        r(x + 2, top + 6, w - 4, 7, BLUE)
        r(x + 4, top + 9, 6, 4, GREEN)
        r(x + w - 8, top + 7, 3, 3, GOLD)
      })
      times(rows, j => {
        if (loaded > 14 + j * 5) r(x + 2, top + 15 + j * 4, pick([1, 0.8, 0.95, 0.6], j + n) * (w - 5), 2, LINE)
      })
    }
    r(x, y, w, h, PAPER)
    within(x, y + 5, x + w, y + h, () => {
      if (short > 0) part(y + short - tall, round - 1, 60)
      part(y + short, round, p)
    })
    r(x, y, w, 4, PALE)
    r(x + 2, y + 1, w - 4, 2, PAPER)
    if (p < 30) r(x, y + 4, (w * p) / 30, 1, CLAY)
  },
  /** A bar for every agent, those that aren't beside him too. In a very narrow window, a call with up to two instead. And of a large workflow how many are done. */
  team(x, y, w, h, t, crew) {
    const { helpers, room, most: allowed = MOST_HELPERS, swarm } = crew
    if (swarm !== undefined) return swarmScreen(x, y, w, h, swarm, () => SCREENS.team(x, y, w, h, t, { ...crew, swarm: undefined }))
    if (helpers.length === 0) return blank(x, y, w, h, t)
    r(x, y, w, h, INK)

    // Where he isn't to have them all about, their faces have no place on his screen either.
    if (room > 0 || allowed < MOST_HELPERS) {
      // One column of bars while they fit, then two, then three. If that won't do, they go right up to the edges: a workflow
      // has up to 16 at work at once, and the lowest screen would be one short. Drawn coarsely they would run into those.
      const agents = everyAgent(crew)
      const easily = Math.floor((h - 1) / 4)
      const most = agents.length > 3 * easily && !paint.isCoarse ? Math.floor(h / 4) : easily
      const across = Math.min(3, Math.ceil(agents.length / most))
      const down = Math.min(most, Math.ceil(agents.length / across))
      const gap = Math.max(4, Math.min(8, Math.floor((h - 1) / down)))
      const thick = gap > 5 ? 3 : 2
      const wide = Math.floor((w - 3) / across)
      const first = y + Math.floor((h - down * gap + gap - thick) / 2)

      return agents.slice(0, across * down).forEach((helper, i) => {
        const left = x + 2 + Math.floor(i / down) * wide
        const top = first + (i % down) * gap
        // The hat's color starts each bar, unless there are too many to leave room for it.
        const from = across === 1 ? 5 : across === 2 ? 3 : 0
        const long = wide - from - 1
        // It only fills when that helper has really finished.
        const soFar = Math.min(0.92, 1 - 1 / (1 + helper.age / 300))
        const filled = helper.cut === undefined ? soFar + (1 - soFar) * ease(helper.leaving ?? 0, 0, 5) : soFar
        const ink = isCut(helper) ? GRAY : hatOf(helper.id)
        if (from > 0) r(left, top, from - 2 + (across === 2 ? 1 : 0), thick, ink)
        r(left + from, top, long, thick, '#3a4742')
        r(left + from, top, Math.max(1, filled * long), thick, ink)
      })
    }
    const calls = helpers.slice(0, 2)
    const tile = Math.floor((w - 1 - calls.length) / calls.length)
    calls.forEach((helper, i) => {
      const { id, isBlinking } = helper
      const left = x + 1 + i * (tile + 1)
      if (isCut(helper)) return callDrops(left, y + 1, tile, h - 2, helper.cut === 'failed')
      const middle = left + Math.floor(tile / 2)
      // They keep their own rhythm: one rests while the other types.
      const p = t + i * 13
      const tap = p % 26 < 19 ? Math.floor(p / 2) % 2 : -1
      const top = y + Math.floor(h / 2) - 4 + (tap === 1 ? 1 : 0)
      const desk = y + Math.floor(h / 2) + 2
      const { color, worn: on } = knownBy(crew, id)
      r(left, y + 1, tile, h - 2, '#33443c')
      r(middle - 6, top, 12, desk + 5 - top, CLAY)
      if (on === undefined) ownHat(middle - 6, top, color)
      within(left, y + 1, left + tile, desk + 5, () => on?.body(middle - 6, top, desk + 5))
      on?.face(middle - 4, top + 2)
      if (isBlinking === true) {
        r(middle - 4, top + 3, 2, 1, INK)
        r(middle + 2, top + 3, 2, 1, INK)
      } else {
        r(middle - 4, top + 2, 1, 2, INK)
        r(middle + 3, top + 2, 1, 2, INK)
      }
      r(middle - 5, desk, 10, 5, PALE)
      r(middle - 1, desk + 2, 2, 1, CLAY)
      r(middle - 7, desk + 5, 14, 1, GRAY)
      r(middle - 7, desk + (tap === 0 ? 3 : 2), 2, 2, HAND)
      r(middle + 5, desk + (tap === 1 ? 3 : 2), 2, 2, HAND)
    })
  },
  stuck: signal,
  /** The desktop of this computer, or what he has in his hand for it, whichever way it is this time. */
  mouse: (x, y, w, h, t, _, __, way) => mouseScreen(x, y, w, h, t, way),
}

/** What a screen was last showing, and how far along it was. `way` is which one it is of those with the mouse, a terminal may have red lines on it, and a shield comes down over what was there `before`. */
export type Shown = { act: Page; t: number; way?: number | undefined; red?: Red; before?: Shown | undefined }
/**
 * Where each screen can stop with nothing left half done, from `t` on: a command that has answered, a line written to its
 * end, a new line of code in, a page that is not scrolling or loading. He gets there before he does something else, and
 * carries on from there.
 */
const RESTS: Record<ScreenAct, (t: number, way?: number) => number> = {
  command: t => Math.ceil(t / 60) * 60,
  reply: t => Math.max(t, t - (t % 12) + 8),
  code: t => Math.max(t, t - (t % 56) + 46) + (t % 56 > 52 ? 102 - (t % 56) : 0),
  read: t => t - (t % 7) + 6,
  web: t => Math.max(t, t - (t % 60) + 30),
  team: t => t,
  stuck: signalRest,
  mouse: mouseRest,
}
export const restOf = ({ act, t, way }: Shown): number => (act === 'shield' || act === 'zeds' || act === 'plan' || act === 'lock' ? t : RESTS[act](t, way))
/** Which command on a terminal is the last, by its round. At rest there is only a prompt after it. And from when on its last line is there. */
export const roundAt = (t: number, isAtRest: boolean): number => Math.floor(t / 60) - (isAtRest && t > 0 && t % 60 === 0 ? 1 : 0)
export const printedAt = (round: number): number => round * 60 + 48
/** Before anything has been written: a prompt waiting. */
const blank = (x: number, y: number, w: number, h: number, t: number): void => {
  r(x, y, w, h, BLACK)
  prompt(x + 2, y + 2)
  if (t % 10 < 5) r(x + 6, y + 1, 2, 3, TERM_GREEN)
}

// ---- Clawd ----

/**
 * How he sits at a computer: typing, only scrolling, trying to get through, or still while he thinks. `beat` is how far
 * along his hands are, which waits while they are still. `aside` turns his eyes to his helpers, and `ex` to his screen.
 * With `isPressing` he presses one last key. For a message `ey` moves his eyes as well, `lift` is how high his left arm is,
 * and `low` how far below the keys each hand has gone, the left one first. On the big keys he `sits` so far down.
 */
type Hands = 'type' | 'scroll' | 'try'
type Pose = { t: number; beat: number; aside: boolean; isThinking?: boolean; isPressing?: boolean; ex?: number | undefined; ey?: number; look?: Eyes | undefined; sits?: number; lift?: number; low?: readonly [number, number]; hands: Hands | 'still'; screen: (x: number, y: number, w: number, h: number) => void }

/** Which stub is down: 0 the left, 1 the right, -1 neither. */
const tapOf = ({ hands, beat, isPressing }: Pose): number => {
  if (hands === 'still') return isPressing === true ? 1 : -1
  if (hands === 'try') return beat % TRY < 3 ? 1 : -1
  if (hands === 'scroll') return beat % 14 < 2 ? 1 : -1

  return beat % 30 < 24 ? Math.floor(beat / 2) % 2 : -1
}
/** On the computer he is too small for he hops between two keys: for how long, and how long until he starts again. */
const HOPS = { type: [48, 60], scroll: [16, 64], try: [16, TRY] } as const
/** Whether that hop starts from the right-hand key. He hops there and back, and rests on the left one. */
export const isFromRight = (beat: number): boolean => Math.floor(beat / 8) % 2 === 1
const handsFor = (scene: Scene): Hands => (scene === 'command' || scene === 'reply' || scene === 'code' ? 'type' : scene === 'stuck' ? 'try' : 'scroll')
/**
 * Where his hands go on from if they stop now: up off the keys, or, for the hopper, on the key he is standing on.
 * `undefined` while a key is still down or he is in the air.
 */
export const handsRest = (scene: Scene, computer: number, beat: number): number | undefined => {
  const hands = handsFor(scene)
  if (computer !== HOPPER && hands === 'try') return beat % TRY < 3 ? undefined : 0
  if (computer !== HOPPER) return hands === 'type' ? (beat % 30 < 24 && beat % 2 === 1 ? undefined : 0) : beat % 14 === 1 ? undefined : 0
  const [lasts, again] = HOPS[hands]
  const p = beat % again
  if (p >= lasts) return 0
  if (p % 8 > 0 && p % 8 < 6) return undefined

  return isFromRight(p + 2) ? 8 : 0
}
/** His eyes at a computer. They lift toward the bubble while he thinks. */
const watch = (left: number, y: number, pose: Pose): void => {
  const [across, down] = [left + paint.lean + (pose.aside ? -3 : (pose.ex ?? 0)), y + Math.round(paint.dip) + (pose.ey ?? 0) - (pose.isThinking === true ? 1 : 0)]
  if (paint.turned === 0) eyes(across, down, pose.look ?? 'open')
  else turnedFace(paint.head[0], Math.round(across), Math.round(down), 12)
}

// ---- The five computers ----

/**
 * How much further down a screen is in the app whose `top` would be over the line above the message box there. The neck of a monitor
 * is so much shorter, and it still stands on the message box: `under` is how much lower than ever all the rest is.
 */
const lowered = (top: number, under = paint.under): number => (paint.isCoarse ? 0 : Math.max(0, paint.line - under - top))
/**
 * One of his screens with its frame: its `top`, how `tall` it is, and the `lowest` its lower edge may be over the message box, unless
 * that goes along with him, as on a laptop.
 */
type Framed = { top: number; tall: number; lowest?: number }
const [LAPTOP, GIANT, MONITOR, MIRRORED]: readonly [Framed, Framed, Framed, Framed] = [{ top: 12, tall: 30 }, { top: 6, tall: 34, lowest: 43 }, { top: 4, tall: 30, lowest: 43 }, { top: 2, tall: 30, lowest: 46 }]
/** Where one of them is as it is drawn, and how tall. The larger he is, the less room there is under that line: once it can't go down any further, it is less tall. */
const framed = ({ top, tall, lowest }: Framed, under = paint.under): readonly [top: number, tall: number] => {
  const at = top + lowered(top, under)

  return [at, Math.min(tall, (lowest === undefined ? top + tall : lowest - under) - at)]
}
/** The edge under his keys. However low he is, a row of it shows over the message box. */
const edgeOf = (x: number, y: number, w: number, h: number): void => r(x, Math.min(y, HEIGHT - 1 - paint.under), w, h, GRAY)
/** What a monitor stands on. */
const foot = (x: number, w: number, h: number): void => r(x, 48 - h - paint.under, w, h, PALE)
const monitor = (screen: Pose['screen']): void => {
  const [top, tall] = framed(MONITOR)
  if (paint.isCoarse) r(60, 33, 8, 12, GRAY)
  else r(61, 33, 6, 12, GRAY)
  r(46, top, 36, tall, GRAY)
  screen(48, top + 2, 32, tall - 4)
  foot(53, 22, 4)
}

/**
 * Claude's spark for the back of his laptop. The real one has twelve thin, uneven stems; at nine dots across there is
 * only room for nine with gaps between them, so these are drawn one dot thick around a small middle.
 */
const SPARK = [
  '..#...#..',
  '...#.#...',
  '#..#.#.#.',
  '.######..',
  '...######',
  '######...',
  '..#.#.#..',
  '.#..#..#.',
  '....#....',
] as const

type Draw = (pose: Pose, desk: Desk) => void
/**
 * One of them. `head` is where the top of his head is there, for his thought to sit above, `front` how far down from that his
 * front shows, and `place` where everything is that a message has to do with. `desk` is all there is without him, `draw` puts
 * him at it, and `bed` is how he sleeps on it once he is out of usage, which may depend on the key he stood on. `sinks` is how much
 * lower he and all of it are in the app, as he comes and as large as he gets, see `sunkAt`, and `bows` how far he bows his head there at
 * most to have room for a thought, see `bowFor`. The rest is about its screen.
 */
export type Computer = Turn & Framed & { sinks?: readonly [number, number]; bows: number; head: number; front: number; place: Place; desk: Desk; bed: (isRight: boolean) => Bed; draw: (pose: Pose) => void }
const computer = (about: Omit<Computer, 'draw'>, draw: Draw): Computer => ({ ...about, draw: pose => draw(pose, about.desk) })
const COMPUTER_LIST: readonly [Computer, ...Computer[]] = [
  // Right up against it, one stub on the keys.
  computer(
    {
      id: 'laptop',
      name: 'Laptop',
      ...LAPTOP,
      sinks: [0, 2],
      bows: 3,
      head: 27,
      front: 16,
      place: { glass: [48, 14, 32, 25], middle: 24, eyes: 31, stub: [8, 35], side: [37, 25], pass: [31, 35], hands: [undefined, [39, 35]] },
      desk: {
        behind: screen => {
          const [top, tall] = framed(LAPTOP)
          r(46, top, 36, tall, GRAY)
          screen(48, top + 2, 32, tall - 5)
        },
        keys: () => {
          r(40, 41, 44, 4, PALE)
          r(40, 45, 44, 3, GRAY)
          keys(43, 42, 10, 4)
        },
      },
      bed: () => ON_LAPTOP,
    },
    (pose, desk) => {
      const down = tapOf(pose) === 1 ? 1 : 0
      const { lift = 0, low } = pose
      desk.behind(pose.screen)
      desk.keys()
      legs(12, 44)
      stub(8, 35 + down - lift)
      stub(35, 35 + down, true)
      body(12, 27 + down, 17 - down)
      hand(39, (down ? 38 : 35) + (low?.[1] ?? 0))
      watch(19, 31 + down, pose)
    },
  ),
  // Too small to reach, so he hops from key to key.
  computer(
    {
      id: 'giant',
      name: 'Giant keyboard',
      ...GIANT,
      sinks: [2, 5],
      bows: 6,
      head: 20,
      front: 16,
      place: { glass: [46, 8, 34, 28], middle: 18, eyes: 24, stub: [2, 28], side: [33, 21], pass: [29, 29], hands: [undefined, undefined] },
      desk: {
        // The screen stands on a foot of its own, clear of the keyboard.
        behind: screen => {
          const [top, tall] = framed(GIANT)
          r(44, top, 38, tall, GRAY)
          screen(46, top + 2, 34, tall - 6)
          r(60, top + tall, 6, 5, GRAY)
          foot(53, 20, 3)
        },
        keys: () => {
          r(2, 40, 39, 4, PALE)
          edgeOf(2, 44, 39, 4)
          keys(5, 41, 9, 4)
        },
      },
      bed: onGiant,
    },
    (pose, desk) => {
      const [lasts, again] = pose.hands === 'still' ? [0, Infinity] : HOPS[pose.hands]
      const beat = pose.beat % again
      const isHopping = beat < lasts
      const u = isHopping ? (beat % 8) / 8 : 0
      const isLeft = isFromRight(beat) && (isHopping || pose.hands === 'still')
      // He hops no higher than up to the line above the message box, and for a thought there is little room for he sits down there.
      const high = paint.isCoarse ? 5 : Math.min(5, 20 + paint.under - paint.line)
      const height = u < 0.75 ? Math.round(Math.sin((u / 0.75) * Math.PI) * high) - (pose.sits ?? 0) : 0
      const across = 8 * Math.min(1, u / 0.75)
      const x = isLeft ? 14 - across : 6 + across
      const lift = height > 0 ? 2 : 0
      desk.behind(pose.screen)
      desk.keys()
      if (u >= 0.75) r((isLeft ? 6 : 14) + 2, 40, 20, 2, GOLD)
      // Sat down, his legs are behind the keys.
      within(-LEFT, -HEIGHT, WIDTH, 40, () => legs(x, 36 - height))
      stub(x - 4, 28 - height - lift - (pose.lift ?? 0))
      stub(x + 23, 28 - height - lift, true)
      body(x, 20 - height)
      watch(x + 7, 24 - height, pose)
    },
  ),
  // Behind it, both stubs going, glancing across at the monitor.
  computer(
    {
      id: 'big',
      name: 'Big keyboard',
      ...MONITOR,
      sinks: [1, 3],
      bows: 5,
      head: 23,
      front: 16,
      place: { glass: [48, 6, 32, 26], middle: 24, eyes: 27, stub: [8, 32], side: [37, 20], pass: [35, 22], hands: [[8, 36], [36, 36]] },
      desk: {
        behind: monitor,
        keys: () => {
          r(4, 42, 40, 4, PALE)
          edgeOf(4, 46, 40, 2)
          keys(7, 43, 9, 4)
        },
      },
      bed: () => ON_BIG,
    },
    (pose, desk) => {
      const tap = tapOf(pose)
      const down = tap === 1 ? 1 : 0
      const { lift = 0, low } = pose
      desk.behind(pose.screen)
      stub(8, 32 + down - lift)
      stub(35, 32 + down, true)
      body(12, 23 + down, 20)
      watch(19, 27 + down, pose)
      desk.keys()
      hand(8 - lift / 3, (tap === 0 ? 39 : 36) - lift * 2 + (low?.[0] ?? 0))
      hand(36, (tap === 1 ? 39 : 36) + (low?.[1] ?? 0))
    },
  ),
  // Sitting on the floor with just his toes out, the keyboard pulled in close.
  computer(
    {
      id: 'small',
      name: 'Small keyboard',
      ...MONITOR,
      bows: 3,
      head: 28,
      front: 16,
      place: { glass: [48, 6, 32, 26], middle: 22, eyes: 32, stub: [6, 36], side: [36, 21], pass: [34, 22], hands: [undefined, [36, 37]] },
      desk: {
        behind: monitor,
        keys: () => {
          r(34, 44, 16, 4, PALE)
          keys(36, 45, 5, 3)
        },
      },
      bed: () => ON_SMALL,
    },
    (pose, desk) => {
      const down = tapOf(pose) === 1 ? 1 : 0
      desk.behind(pose.screen)
      stub(6, 36 + down - (pose.lift ?? 0))
      stub(33, 36 + down, true)
      body(10, 28 + down, 18 - down)
      r(12, 46, 5, 2, HAND)
      r(27, 46, 5, 2, HAND)
      watch(17, 32 + down, pose)
      desk.keys()
      hand(36, (down ? 40 : 37) + (pose.low?.[1] ?? 0))
    },
  ),
  // Facing out behind it, his work in a window beside him.
  computer(
    {
      id: 'behind',
      name: 'Behind the laptop',
      ...MIRRORED,
      sinks: [3, 6],
      bows: 4,
      head: 20,
      front: 12,
      place: { glass: [44, 6, 36, 24], middle: 22, eyes: 24, stub: [3, 28], side: [35, 18], pass: [31, 20], hands: [[2, 41], [38, 41]] },
      desk: {
        behind: screen => {
          const [top, tall] = framed(MIRRORED)
          r(42, top, 40, tall, GRAY)
          r(42, top, 40, 4, PALE)
          r(44, top + 1, 2, 2, RED)
          r(47, top + 1, 2, 2, GOLD)
          r(50, top + 1, 2, 2, GREEN)
          screen(44, top + 4, 36, tall - 6)
        },
        keys: () => {
          r(6, 32, 32, 14, PALE)
          if (paint.isCoarse) r(20, 36, 4, 4, CLAY)
          else {
            // In the middle of as much of the lid as there is.
            const y = 36 - Math.ceil(paint.under / 2)
            put(20, y, 4.5, 5.5, CLAY)
            put(19.5, y + 0.5, 5.5, 4.5, CLAY)
            stamp(20, y + 0.5, SPARK, { '#': PAPER })
          }
          r(2, 45 - paint.under, 40, 3, GRAY)
        },
      },
      bed: () => OVER_LID,
    },
    (pose, desk) => {
      const tap = tapOf(pose)
      const down = tap === 1 ? 1 : 0
      const { lift = 0, low } = pose
      const look = pose.hands === 'still' || pose.hands === 'try' ? 0 : pick([0, 1, 1, 0], Math.floor(pose.t / 9))
      desk.behind(pose.screen)
      Object.assign(paint, { lid: 32, isAside: true })
      body(10, 20 + down, 14)
      Object.assign(paint, { lid: undefined, isAside: false })
      watch(15 + look, 24 + down, pose)
      desk.keys()
      // The hand that has something in it leaves the typing to the other one.
      const [x, y] = [2 + lift * 0.8, (tap === 0 && dressed.hold === undefined ? 38 : 41) - paint.under - lift * 2.6 + (low?.[0] ?? 0)]
      dressed.hold?.(x, y)
      hand(x, y)
      hand(38, (tap === 1 ? 38 : 41) - paint.under + (low?.[1] ?? 0))
    },
  ),
]
export const COMPUTER: Kind<Computer> = { id: 'computer', title: 'At the computer', when: 'One for each answer, until it is done', turns: COMPUTER_LIST }
export const COMPUTERS = COMPUTER_LIST.length
export const computerAt = (place: number): Computer => pick(COMPUTER_LIST, place)
/**
 * How much lower he is at one of them in the app, with all that is on it. There the line that says how long Claude has been at it
 * ends right over him, see `CLEAR`, and a high screen or a thought over a high seat would be in front of that. So what he sits at is a
 * little less high there. All of it is still to be seen: what stands on the message box goes up by as much, see `paint.under`. The larger
 * he is, the more of that line is beside him, and the lower he is. A terminal keeps a row free there, and his drawing goes by whole characters in it.
 */
export const sunkAt = (place: number): number => {
  const [comes, most] = computerAt(place).sinks ?? [0, 0]

  return paint.isCoarse ? 0 : comes + Math.round((most - comes) * largeness())
}
/** The top of the screen at one of them as it is drawn. */
const screenAt = (at: number): number => computerAt(at).top + sunkAt(at) + lowered(computerAt(at).top, sunkAt(at))
/** Where everything is at one of them as it is drawn, by how low he is there: in the app some screens are lower still, and his hands beside a laptop aren't. */
export const placeAt = (at: number): Place => {
  const { place, id, ...screen } = computerAt(at)
  const { glass: [x, y, w, h], hands: [left, right] } = place
  const [top, tall] = framed(screen, sunkAt(at))
  const beside = (one: typeof left): typeof left => one && [one[0], one[1] - sunkAt(at)]
  // A letter is no higher than that line either, nor is the screen where one bulges through it.
  const below = ([a, b]: readonly [number, number], room: number): readonly [number, number] => [a, Math.max(b, paint.line - sunkAt(at) + room)]

  return { ...place, glass: [x, y + top - screen.top, w, h + tall - screen.tall], side: below(place.side, 5), pass: below(place.pass, 2), hands: id === 'behind' ? [beside(left), beside(right)] : [left, right] }
}
/** How much room his thought takes over his head as he is largest: six rows of it, and its two small ones. */
const HEADROOM = 10
/**
 * How far he bows his head for a thought to have room between that and the line above the message box, which as he comes it always
 * has. `head` is where the top of it is, and `most` how far he can.
 */
const bowFor = (head: number, most: number): number => (largeness() === 0 ? 0 : Math.max(0, Math.min(most, paint.line + HEADROOM - head)))
/** How far he can on his feet, how much of it he does by sitting down on the big keys, and how far down his head ever goes. */
const [BOWS, SITS, DIPS] = [3, 3, 7] as const
/** The one he is too small for. */
export const HOPPER = COMPUTER_LIST.findIndex(({ id }) => id === 'giant')

// ---- Everything else he does ----

/** How long a happy jump lasts, in tenths of a second. */
export const JUMP = 13
/** When its sparks fly, from and to. */
export const SPARKS = [3, 11] as const
/** A happy jump: a crouch, a small hop, a landing, then a smaller one. `up` is how high, `squash` how much he gives. */
const jumpAt = (t: number, high: number): { up: number; squash: number } => {
  const arc = (from: number, to: number): number => (t <= from || t >= to ? 0 : (t - from) / (to - from))
  const hop = (p: number): number => 4 * p * (1 - p)
  const give = (p: number): number => Math.sin(p * Math.PI)

  return {
    up: high * (hop(arc(1.5, 7)) + 0.5 * hop(arc(8, 11.7))),
    squash: high * (0.22 * give(arc(0, 1.5)) + 0.22 * give(arc(7, 8)) + 0.15 * give(arc(11.7, JUMP))),
  }
}

const stand = (look: Eyes, glance = 0, arms = 0, squash = 0): void => {
  legs(12, 44)
  stub(8, 36 - arms + squash)
  stub(35, 36 - arms + squash, true)
  body(12, 28 + squash, 16 - squash)
  eyes(16 + glance, 32 + squash, look, 14)
}

// ---- How he gets up at once ----

/** Which computer he gets up from, which way he had the mouse there, how far along his hands were, and what was on his screen. */
type Left = { computer: number; mouse?: number | undefined; beat: number; shown?: Shown | undefined }
/** He gets up where he is. `down` is how far down he was, if he was on his way somewhere, and `desk` is there if he was at one. */
export type Rising = { down: number; desk?: Left }
/** Frames that takes. */
export const STANDS_UP = 10
/** How far to the right of where he is at first he is at a computer: on another key, or with the pointer in his hand. */
const movedAt = ({ computer, mouse, beat }: Left): number => (mouse !== undefined ? movedTo(mouse, computer, computerAt(computer).place.glass) : computer === HOPPER && isFromRight(beat) ? 8 : 0)
/** Draws something further right, and further down behind the message box. */
const shifted = (x: number, y: number, draw: () => void): void => {
  const { origin, drop } = paint
  Object.assign(paint, { origin: origin + x, drop: drop + y })
  draw()
  Object.assign(paint, { origin, drop })
}
/** How far down his arms are from the top of his head as he stands. */
const ARMS = 8
/**
 * Draws him with his hand `by` of the way to the mouse or the pointer, from 0 to 1. It comes out from behind the end of that arm, which goes
 * down to where he has it as he sits there. `head` is the top of his head there.
 */
const reaching = ({ isRight, arm, hand: at }: Grip, head: number, by: number, draw: () => void): void => {
  const { raised, parts: { length } } = paint
  const up = (head + ARMS - arm[1]) * by
  paint.raised = isRight ? [raised[0], raised[1] + up] : [raised[0] + up, raised[1]]
  draw()
  paint.raised = raised
  // Only now it is known where that arm is.
  const he = paint.parts.splice(length)
  const [x, y] = paint.arms[isRight ? 1 : 0]
  hand(x + (at[0] - arm[0]) * by, y + (at[1] - arm[1]) * by)
  paint.parts.push(...he)
}
/**
 * How he is on the way if he gets up for something silly: `draw` is him, still so much at his desk, from 1 to 0, and with so much left of
 * what he has around him. With any of that he `isBehind` the desk as it comes up, or it would sink in front of his screen.
 */
type OnHisWay = { draw: (atDesk: number, around: number) => void; isBehind: boolean }
/**
 * He never goes out of sight for it: only his desk goes down behind the message box, quicker and quicker, and he comes off it and
 * onto his feet. From high up he goes down with it until he is on the ground.
 */
const standsUp = ({ down, desk: left }: Rising, t: number, screen: (shown: Shown | undefined) => Pose['screen'], silly?: OnHisWay): void => {
  const togo = 1 - ease(t, 0, STANDS_UP)
  // Out of sight he may have been already, so that goes quickest at first.
  const under = down * (1 - t / STANDS_UP) ** 2
  if (left === undefined) return shifted(0, under, () => stand('open'))
  const { head, desk } = computerAt(left.computer)
  // Where his screen is as drawn: the mouse or the pointer he leaves there is by it.
  const place = placeAt(left.computer)
  paint.under = sunkAt(left.computer)
  const sinks = paint.under + (HEIGHT - paint.under - down) * (t / STANDS_UP) ** 2
  // At the last three he sits behind his keyboard. The mouse or the pointer goes with the rest.
  const alone = { back: () => (left.computer > HOPPER ? undefined : desk.keys()), front: () => (left.computer > HOPPER ? desk.keys() : undefined) }
  const there = { computer: left.computer, glass: place.glass, desk }
  const at = left.shown === undefined ? 0 : restOf(left.shown)
  const { back, front } = left.mouse === undefined ? alone : withoutHim(left.mouse, there, at)
  // How far down the lower edge of his screen is: 1 with all of it out of sight, 0 as that edge gets to the message box, and below 0 once
  // there is something to be seen under it. By then all he had around him is gone, and from there on he reaches for the mouse, though
  // not in a terminal.
  const [, y, , tall] = place.glass
  const lowAt = (sunk: number): number => (y + tall + down + sunk - HEIGHT) / (y + tall)
  const low = lowAt(sinks)
  const by = low < 0 ? low / lowAt(paint.under) : 0
  const grip = silly === undefined || left.mouse === undefined || by === 0 || paint.isCoarse ? undefined : gripAt(left.mouse, there, at)
  const draw = (): void => (silly === undefined ? stand('open', 3 * togo) : silly.draw(togo, Math.max(0, low)))
  const he = (): void => shifted((place.middle - 24 + movedAt(left)) * togo, Math.min(0, head - 28 + sinks) + under, () => (grip === undefined ? draw() : reaching(grip, head, by, draw)))
  // Whoever reaches for something on the desk is in front of it.
  const isBehind = silly?.isBehind === true && grip === undefined
  if (isBehind) he()
  shifted(0, down + sinks, () => {
    desk.behind(screen(left.shown))
    back()
  })
  if (!isBehind) he()
  shifted(0, down + sinks, front)
}

// ---- How he celebrates ----

/** A small celebration, `lasts` tenths of a second. After that he only stands there and smiles, as he does without one. */
export type Cheer = Turn & { lasts: number; draw: (t: number) => void }
const smiles = (t: number, arms = 0, squash = 0): void => stand(t < 23 ? 'happy' : 'open', 0, arms, squash)
const hopsTwice = (t: number): void => {
  const { up, squash } = jumpAt(t, 7)
  // A few small sparks off the top of the first hop, gone in under a second.
  if (t >= SPARKS[0] && t < SPARKS[1]) {
    const u = (t - SPARKS[0]) / (SPARKS[1] - SPARKS[0])
    const spread = 1 - (1 - u) ** 2
    const sparks = [[-20, -8, GOLD], [-11, -15, GREEN], [0, -18, PALE], [11, -15, RED], [20, -8, GOLD]] as const
    sparks.forEach(([dx, dy, color]) => r(23 + dx * spread, 28 + dy * spread, u > 0.7 ? 1 : 2, u > 0.7 ? 1 : 2, color))
  }
  paint.drop -= up
  smiles(t, Math.min(4, up), Math.round(squash))
}
export const CHEER: Kind<Cheer> = {
  id: 'done',
  title: 'Finished',
  when: 'Once an answer is done',
  mayBeNone: true,
  without: 'He only smiles.',
  turns: [{ id: 'hops', name: 'Hops twice', lasts: JUMP, still: 6, draw: hopsTwice }],
}

/** How high such a letter is, `u` on its way up: the larger he is, the lower it begins, and it is gone by the line above the message box. */
const zAt = (u: number): number => (largeness() === 0 ? 20 - u * 0.42 : paint.line + 12 - (u * 12) / 46)
/** A letter drifting up, which comes in a row at a time and goes the same way: all its rows but those before `first` and after `last`. */
const letterZ = (x: number, y: number, isBig: boolean, first: number, last: number): void => {
  const rows = isBig ? ['####', '..#.', '.#..', '####'] : ['###', '.#.', '###']
  rows.forEach((row, j) => {
    if (j < first || j > last) return
    const from = row.indexOf('#')
    r(x + from * 2, y + j * 2, (row.lastIndexOf('#') - from + 1) * 2, 2, LINE)
  })
}

// ---- The helpers ----

/** What a helper's little screen shows: a terminal, a page or some code, 14 by 11. */
const littleScreen = (x: number, y: number, kind: number, t: number, frame: string): void => {
  const back = kind === 0 ? BLACK : kind === 1 ? PAPER : '#26343c'
  const last = Math.floor(t / 14)
  const lines = (many: number, line: (i: number, j: number, indent: number, long: number) => void): void =>
    times(many, j => {
      const i = last + j
      const indent = kind === 0 && i % 3 === 0 ? 2 : kind === 2 ? pick([0, 2, 2, 4, 2], i) : 0
      const whole = Math.min(12 - indent, pick([9, 6, 11, 4, 8, 10, 5], i))
      line(i, j, indent, j === many - 1 ? Math.min(whole, (t % 14) * 1.1) : whole)
    })
  if (paint.isCoarse) {
    // Only two lines with an edge around them, and in the color of that, as there is no room for a third. Or none, if they
    // would run into it.
    r(x + 1, y + 1, 12, 10, back)
    return paint.isCoarsest ? undefined : lines(2, (_, j, indent, long) => r(x + 2 + indent, y + 3 + j * 4, Math.min(long, 9 - indent), 2, frame))
  }
  r(x, y, 14, 11, back)
  lines(4, (i, j, indent, long) => {
    const color = kind === 0 ? TERM_GREEN : kind === 1 ? (i % 4 === 0 ? CLAY : LINE) : pick([BLUE, PALE, GOLD, MINT, PALE], i)
    if (kind === 0 && i % 3 === 0) r(x + 1, y + 1 + j * 2.5, 1, 1, GOLD)
    r(x + 1 + indent, y + 1 + j * 2.5, long, 1, color)
  })
}
/**
 * One helper, half his size, right up against a little laptop. With nothing on it has a hat in the color of its bar. Once
 * it is dressed, its laptop has that color instead, whatever it wears. Agents of its own sit on that laptop.
 */
const helperAt = (left: number, helper: Helper, { color, worn: on }: Known, tiny: readonly Tiny[]): void => {
  const { id, age, cut, drop: down = 0, stride = 0, isBlinking, reads } = helper
  const leaving = cut === undefined && reads === undefined ? helper.leaving : undefined
  const { ey, isNodding } = reads === undefined ? { ey: 0, isNodding: false } : attends(reads)
  const holds = reads !== undefined && isHolding(reads)
  // Drawn coarsely it comes out sharpest just there, and it is too small to nod along as it types.
  paint.origin = left + INSET - (paint.isCoarse ? 1 : 0)
  paint.drop = down
  // Drawn coarsely nothing of them could be made out. They still have their bars on his screen.
  const sitting = (): void => (paint.isCoarse ? undefined : tiny.forEach(one => tinyAt(one, hatOf(one.id))))
  if (isCut(helper)) {
    gaveOut(helper.leaving ?? 0, cut === 'failed', color, isBlinking === true, on)
    return sitting()
  }
  // Each keeps its own rhythm.
  const t = age + id * 13
  const isDone = leaving !== undefined
  const isDown = !isDone && reads === undefined && t % 26 < 19 && Math.floor(t / 2) % 2 === 1
  const { up, squash } = jumpAt(leaving ?? 0, 4)
  const give = Math.round(squash)
  const top = 37 + ((isDown || isNodding) && !paint.isCoarse ? 1 : 0) + give
  const frame = on === undefined ? GRAY : color
  r(17, 32, 16, paint.isCoarse ? 16 : 13, frame)
  littleScreen(18, 33, id % 3, t, frame)
  sitting()
  if (reads?.how === 'face') hisFace(18, 33, reads, frame)
  if (holds) heldPage(reads)
  if (!paint.isCoarse) {
    r(14, 45, 20, 2, PALE)
    r(14, 47, 20, 1, GRAY)
  }
  // Three tiny sparks off the top of its hop, gone almost at once.
  if (isDone && leaving >= SPARKS[0] && leaving < SPARKS[1] - 1) {
    const u = (leaving - SPARKS[0]) / (SPARKS[1] - 1 - SPARKS[0])
    const spread = 1 - (1 - u) ** 2
    const size = u > 0.6 ? 0.5 : 1
    ;([[-6, -4], [0, -7], [6, -4]] as const).forEach(([dx, dy]) => put(7 + Math.round(dx * spread * 2) / 2, 30 + Math.round(dy * spread * 2) / 2, size, size, GOLD))
  }
  // Only the helper jumps, not its laptop.
  paint.drop = down - up
  miniLegs(0, stride)
  /** Draws something, and answers which pieces that took. */
  const pieces = (draw: () => void): number[] => {
    const { length } = paint.parts
    draw()
    return paint.parts.slice(length).map((_, i) => length + i)
  }
  const [leftAt, rightAt] = [top + (isDone ? 2 : 4), top + (isDone || holds ? 2 : 4)]
  r(0, leftAt, 2, 2, CLAY)
  on?.arm(0, leftAt, false)
  const arm = pieces(() => {
    r(12, rightAt, 2, 2, CLAY)
    on?.arm(13, rightAt, true)
  })
  on?.side(0, leftAt + 2, top + 5, false)
  on?.side(13, rightAt + 2, top + 5, true)
  r(1, top, 12, 46 - top, CLAY)
  if (on === undefined) ownHat(1, top, color)
  else on.body(1, top, 46)
  const grip = Math.round(isDown ? 43 : holds ? holdsAt(reads) : 41)
  const hold = pieces(() => {
    if (isDone) return
    r(13, grip, 2, 2, HAND)
    on?.arm(13, grip, true)
  })
  Object.assign(clicked, { arm: [...arm, ...hold], sew: (by: number) => on?.side(13, rightAt + 2 - by, top + 5, true), face: on?.face })
  if (clicked.mini?.(id) === true) return
  on?.face(4, top + 2 + (isDone || isNodding ? 0 : ey))
  miniEyes().forEach(q => {
    // A smile that small would only be a smudge, drawn coarsely.
    if (isDone && !paint.isCoarse) {
      r(q - 1, top + 3, 1, 1, INK)
      r(q, top + 2, 1, 1, INK)
      r(q + 1, top + 3, 1, 1, INK)
    } else if (isBlinking === true || isNodding) r(q - 1, top + 3, 2, 1, INK)
    else r(q, top + 2 + ey, 1, 2, INK)
  })
}
/** Whether he only sits there with his hands still, and looks at his screen or thinks. */
export const isSitting = (scene: Scene): boolean => scene === 'think' || scene === 'pause' || scene === 'lost' || scene === 'shielded'
/** Whether a scene has him at a computer, so that his eyes are turned toward it a little. */
export const isAtComputer = (scene: Scene): boolean => isSitting(scene) || scene === 'nap' || isScreenAct(scene)
export const isScreenAct = (scene: Scene): scene is ScreenAct => Object.hasOwn(SCREENS, scene)

/** Which way he is passing the time, how far into it he is, in tenths of a second, and how much he is still at it, from 1 to 0. `free` is how far there was to wander when he began. */
export type Idle = { which: number; t: number; into?: number; free?: number }
/**
 * Every agent at work, how many of them there is room for beside him, and the most he may have there, if he is to have fewer.
 * `tiny` are the agents of those agents, and `swarm` is there while a workflow has more of them than fit.
 */
export type Crew = { helpers: readonly Helper[]; room: number; most?: number; tiny?: readonly Tiny[]; swarm?: Swarm | undefined }
/** Everyone who has a bar on his screen: each agent, and right after it those of its own. */
const everyAgent = ({ helpers, tiny = [] }: Crew): readonly (Helper | Tiny)[] => {
  // One that is just getting a mini of its own is among those already.
  const others = tiny.filter(one => !helpers.some(({ id }) => id === one.id))

  return [...helpers.flatMap(helper => [helper, ...others.filter(({ of }) => of === helper.id)]), ...others.filter(({ of }) => !helpers.some(({ id }) => id === of))]
}
const ALONE: Crew = { helpers: [], room: 0 }

/** How long the clock has been ringing when he opens his eyes. */
const WAKES_AT = 9
/** When he lets go of what he holds, once he has dozed off on his feet. */
const NODS_OFF = 2

/** Where he is between one thing and the next. Left out, he is right in the middle of the one he is at. */
export type Between = {
  /** How far along his hands are, and whether they have stopped. */
  beat?: number
  isResting?: boolean
  /** What his screen held before, and how much of it the new one has come down over, from 0 to 1. */
  cover?: { from: Shown | undefined; by: number } | undefined
  /** How much there is of what hangs over his head, his thought or his snores, from 0 to 1. */
  aloft?: number
  /** How far he is on his way out of a scene, how far his screen has gone off, and how far his nightcap and cocoa have come, from 0 to 1. */
  leaving?: number
  off?: number
  cap?: number
  cocoa?: number
  /** The little terminal or the monitor beside him, and the laptop he presses batches on. */
  leftOn?: LeftOn | undefined
  press?: Press | undefined
  /** The message he is at, which plays over it all, and the planes in the air. */
  show?: Show | undefined
  planes?: readonly Plane[]
  /** What silly thing he does instead of only thinking, how far into it he is, and how much he is still at it, from 1 to 0. `up` is how far he is up from his desk, from 0 to 1, if he does it on his feet. */
  silly?: { which: number; t: number; into: number; up?: number } | undefined
  /** What he has on. */
  outfit?: Look
  /** How he is turning up, and how many frames into it he is, or into getting `up` where he is. */
  arriving?: { which: number; t: number; up?: Rising } | undefined
  /** Which way he celebrates, or one there isn't if he only smiles. */
  cheer?: number
  /** Out of usage: what his clock says and how long it has been ringing, and what the two at the bar have on. */
  clock?: Clock | undefined
  rung?: number | undefined
  guests?: readonly [Look, Look]
  /** The note on his forehead, while a loop or a reminder waits. */
  note?: Note | undefined
  /** A message from the person's phone: how far it is, and how far it has been put away for something else, from 0 to 1. */
  phone?: { t: number; gone: number } | undefined
  /** Which way he uses the mouse, if that has him sit differently. */
  mouse?: number | undefined
  /** What there is of whatever is being tried out. */
  trying?: Trying | undefined
}

/**
 * One frame of a scene, `t` tenths of a second in, at one of the five computers.
 * `down` is how far he has slipped behind the message box, on his way to another seat.
 * `shown` is what the screen holds: how far its own work has got, or the last work, which he thinks over.
 */
export const frame = (scene: Scene, t: number, computer: number, shown?: Shown, crew: Crew = ALONE, down = 0, idle?: Idle, isBlinking = false, between: Between = {}): Part[] => {
  paint.isBlinking = isBlinking
  paint.parts = []
  const { helpers, room } = crew
  const { cover, aloft = 1, isResting = false, leaving = 0, off = 0, cap = 1, cocoa = 1, show, planes = [], rung, guests = [{}, {}] } = between
  const his = room * HELPER_WIDTH
  const isBeside = ({ place, isHidden }: Helper): boolean => place <= room - 1 && isHidden !== true
  helpers.filter(isBeside).forEach(helper => helperAt(his - (helper.place + 1) * HELPER_WIDTH, helper, knownBy(crew, helper.id), (crew.tiny ?? []).filter(({ of }) => of === helper.id)))
  paint.origin = his + LEFT
  if (between.trying !== undefined) beside(between.trying)
  const silly = between.silly && sillyAt(between.silly.which)
  const { t: into = 0, into: still = 1, up = 1 } = between.silly ?? {}
  /** Whether he is up from his desk for something silly, or on his way there or back. */
  const isUp = scene === 'think' && silly?.plays !== undefined
  // Up from his desk he is on the ground, and on the way `standsUp` has his desk go down from as low as it is.
  paint.under = isAtComputer(scene) && !isUp ? sunkAt(computer) : 0
  paint.drop = down + paint.under
  // His thought is no higher than the screen beside him.
  paint.clear = isAtComputer(scene) ? Math.max(paint.line, screenAt(computer)) : paint.line
  dress(between.outfit, between.cap)
  const { note } = between
  const [notes, noteAt] = [attendsTo(note), isAtComputer(scene) ? Math.round(10 - (isUp ? 2 * up : 0)) : 8]
  if (note !== undefined) stick(note, noteAt)
  /** A screen he is only looking at: at rest, with a cursor waiting. */
  const resting = (x: number, y: number, w: number, h: number, what: Shown | undefined): void =>
    what === undefined ? blank(x, y, w, h, t) : what.act === 'shield' ? shield(x, y, w, h, scene === 'shielded' ? t : SHIELD_IS_UP, leaving, () => resting(x, y, w, h, what.before)) : what.act === 'zeds' ? zeds(x, y, w, h, what.t) : what.act === 'plan' ? blueprint(x, y, w, h, what.t) : what.act === 'lock' ? padlock(x, y, w, h, what.t) : SCREENS[what.act](x, y, w, h, restOf(what), crew, t, what.way, what.red)
  const covering = (now: Pose['screen']): Pose['screen'] => (x, y, w, h) => {
    if (cover === undefined) now(x, y, w, h)
    else {
      const edge = y + Math.round(h * cover.by)
      within(x, edge, x + w, y + h, () => resting(x, y, w, h, cover.from))
      within(x, y, x + w, edge, () => now(x, y, w, h))
    }
    // A message comes down over his work, and his work over it again.
    if (show !== undefined && staged?.screen !== undefined) {
      const edge = y + Math.round(h * (show.isOver === true ? 1 - show.over : show.over))
      within(x, show.isOver === true ? edge : y, x + w, show.isOver === true ? y + h : edge, staged.screen)
    }
    if (off > 0) goesOff(x, y, w, h, off)
  }

  const hisBeat = show?.keys ?? between.beat
  const staged = show && stage(show, placeAt(computer), computer === HOPPER && isFromRight(hisBeat ?? 0), id => knownBy(crew, id))
  /** While he is at a message he has eyes and hands for nothing else. */
  const attending = ({ ex, ey, isAside: aside, look, lift, low }: Staged): Partial<Pose> => ({ ex, ey, aside, look, lift, low, hands: show?.keys === undefined ? 'still' : 'type' })

  // He glances across when the work of one beside him comes to nothing.
  const isCalled = helpers.some(helper => isCut(helper) && isBeside(helper) && isIn(helper.leaving ?? 0, ...NOTICED))

  const { desk } = computerAt(computer)
  const place = placeAt(computer)
  /** Him at his computer, or with the mouse or the pointer in his hand. */
  const sits = (pose: Pose): void => {
    if (between.mouse === undefined) return computerAt(computer).draw(pose)
    const { screen, low = [0, 0] } = pose
    atMouse(between.mouse, { computer, glass: place.glass, behind: () => desk.behind(screen), desk, low, watch: (left, y) => watch(left, y, pose) }, shown === undefined ? 0 : isScreenAct(scene) ? shown.t : restOf(shown))
  }
  /** How far to the right he is of where he is at first. */
  const moved = (beat: number): number => movedAt({ computer, mouse: between.mouse, beat })
  const thoughtAt = (beat: number, at: number, size: number): void => thought(moved(beat), computerAt(computer).head + bows, at, size)
  /** One from a file is all of him and what he has there. No more than `most` is left of what he has, from 1 to 0. In a terminal it goes just as he does. */
  const plays = (most = 1): void => {
    Object.assign(paint, { into: still, around: paint.isCoarse ? undefined : Math.min(still, most) })
    silly?.plays?.(into)
    Object.assign(paint, { into: 1, around: undefined })
  }
  /** How far he has let go of what he holds, if that takes both his hands. */
  const free = (silly?.takesBoth?.(into) ?? 0) * still
  /** The same at his computer, where he may take a letter in both hands as well. */
  const letsGo = Math.max(free, staged?.both ?? 0)
  const { lid: hisLid, drops, clock: clockAt } = computerAt(computer).bed(isFromRight(hisBeat ?? 0))
  // Only as he sleeps there may be a clock beside him.
  const sitsWithout = (draw: () => void): void => lettingGo(letsGo, clockAt < 0 ? BESIDE_HIM : drops, draw, hisLid === undefined ? undefined : [4, 41 - paint.under])
  /** How far his head is bowed for the thought over it, as far as that is there: on the big keys he sits down for some of it. */
  const thinks = scene === 'think' || scene === 'ponder' ? aloft : (staged?.thought?.size ?? 0)
  const bows = Math.round((isAtComputer(scene) ? bowFor(computerAt(computer).head + sunkAt(computer), computerAt(computer).bows) : bowFor(28, BOWS)) * thinks)
  paint.tips = largeness() > 0 && thinks >= 1 ? paint.clear : undefined
  const satDown = computer === HOPPER && between.mouse === undefined && isAtComputer(scene) ? Math.min(SITS, bows) : 0
  const bowed = bows - satDown
  /** So much further it goes for something else, never down into what is in front of him. */
  const deeper = (dip: number): number => bowed + dip * (1 - bowed / DIPS)
  /** How he is meanwhile, on the way back from it to looking where he otherwise would. */
  const daft = (ex: number, ey: number): Required<Daft> => {
    const { dip = 0, lean = 0, turned = 0, arms = [0, 0], feet = [0, 0], offKeys = 0, ex: x = ex, ey: y = ey, look = 'open' } = silly?.pose(into) ?? {}
    const back = (from: number, to: number): number => from + (to - from) * still

    return { dip: dip * still, lean: lean * still, turned: turned * still, arms: [arms[0] * still, arms[1] * still], feet, offKeys: offKeys * still, ex: back(ex, x), ey: back(ey, y), look: still < 0.5 ? 'open' : look }
  }

  paint.lean = 0
  const isNews = between.leftOn?.news !== undefined
  // What he minds of whatever is being tried out: a padlock, your page, or a command that failed. The note goes before that.
  const locked = shown?.act === 'lock' ? shown.t : undefined
  const minds = notes !== undefined ? undefined : locked !== undefined && (scene === 'lost' || scene === 'think') ? atLock(locked) : between.trying?.minds
  const minding = minds && { aside: false, ex: minds.ex, ey: minds.ey, look: minds.look }
  /** Has him lower his head for that, and lift his arms, as he is drawn. */
  const heeds = (draw: () => void): void => {
    if (minds === undefined) return draw()
    const { dip, raised } = paint
    Object.assign(paint, { dip: dip + minds.dip, raised: [raised[0] + minds.arms, raised[1] + minds.arms] })
    draw()
    Object.assign(paint, { dip, raised })
  }
  if (notes !== undefined && !isAtComputer(scene)) standsWith(notes)
  else if (isUp) {
    /** Whether he is in the middle of it, or puts it away because he was called. */
    const isAtIt = into > 0 && into < (silly?.lasts ?? 0)
    // He gets up as he does when someone says no, and sits down the same way backwards. His thought is away while he is up.
    standsUp({ down: 0, desk: { computer, mouse: between.mouse, beat: hisBeat ?? 0, shown } }, up * STANDS_UP, left => covering((x, y, w, h) => resting(x, y, w, h, left)), {
      draw: (atDesk, around) => {
        // Called away, whatever he puts away meanwhile goes down no further than his feet.
        if (isAtIt) within(-LEFT, -HEIGHT, WIDTH, HEIGHT, () => plays(around))
        else stand('open', 3 * atDesk, 0, Math.round(bows * Math.max(0, 1 - 2 * up)))
        thought((24 - place.middle) * atDesk, 28 + (isAtIt ? 0 : Math.round(bows * Math.max(0, 1 - 2 * up))), t, aloft * (1 - 2 * up))
      },
      isBehind: isAtIt,
    })
  } else if (isSitting(scene)) {
    const beat = hisBeat ?? 0
    const stares = scene === 'shielded' ? facing(t, leaving) : undefined
    const { dip, lean, turned, arms, offKeys, ex, ey, look } = daft(0, 0)
    if (silly !== undefined) Object.assign(paint, { dip, lean, turned: Math.round(turned), raised: arms })
    paint.dip = deeper(paint.dip)
    if (stares !== undefined) Object.assign(paint, { lean: stares.lean, shrug: stares.shrug })
    const isPressing = locked !== undefined && scene === 'lost' && isTryingKey(locked)
    sitsWithout(() => heeds(() => sits({
      t,
      beat,
      hands: 'still',
      sits: satDown,
      // He sits turned a little toward his screen, so any further and an eye would be off his face.
      ...(silly !== undefined && { ex: Math.min(2, ex), ey, look, low: [14 * offKeys, 14 * offKeys] as const }),
      aside: isCalled,
      isPressing: isPressing || (off > 0 && off < 0.4),
      isThinking: scene === 'think',
      screen: covering((x, y, w, h) => resting(x, y, w, h, shown)),
      ...(stares && { ex: stares.ex, ey: stares.ey, look: stares.look }),
      ...(notes && { ex: notes.isSquinting ? 1 : notes.ex, ey: notes.isSquinting ? (paint.isCoarse ? 0 : -2) : notes.ey, look: notes.look, low: [14 * notes.hands, 14 * notes.hands] as const }),
      ...minding,
      ...(staged && attending(staged)),
    })))
    Object.assign(paint, { dip: 0, turned: 0, raised: [0, 0], shrug: 0 })
    if (silly !== undefined) silly.draw(into, { x: moved(beat), y: computerAt(computer).head + bows, size: aloft, front: computerAt(computer).front - (computerAt(computer).front < 16 ? bowed : 0), into: still, plain: t })
    else if (scene === 'think') thoughtAt(beat, t, aloft)
  } else if (isScreenAct(scene)) {
    const tries = scene === 'stuck' ? trying(t, shown?.t ?? t, leaving) : undefined
    paint.lean += tries?.lean ?? 0
    paint.shrug = tries?.shrug ?? 0
    paint.dip = bowed
    const isTyping = scene === 'mouse' && computer !== HOPPER && isTypingAt(shown?.way ?? 0, shown?.t ?? 0)
    sitsWithout(() => heeds(() => sits({
      t,
      beat: isTyping ? (shown?.t ?? 0) : (hisBeat ?? t),
      hands: isResting ? 'still' : isTyping ? 'type' : handsFor(scene),
      sits: satDown,
      isPressing: off > 0 && off < 0.4,
      ex: tries?.ex,
      look: tries?.look,
      aside: isCalled || (scene === 'team' && helpers.some(isBeside) && t % 70 > 44),
      screen: covering((x, y, w, h) => (shown?.act === 'plan' ? blueprint(x, y, w, h, shown.t) : SCREENS[scene](x, y, w, h, shown?.t ?? t, crew, undefined, shown?.way, shown?.red))),
      ...minding,
      ...(staged && attending(staged)),
    })))
    paint.shrug = paint.dip = 0
  } else if (scene === 'ponder') {
    // On his feet with no computer yet, looking up at the thought and now and then away.
    const looks = t % 60 < 34 ? 2 : -1
    if (silly === undefined) {
      const pose = between.phone !== undefined ? looksAt(between.phone.t) : minds === undefined ? { ex: looks, ey: -1 } : { ex: minds.ex, ey: minds.ey, look: minds.look, squash: minds.dip, left: minds.arms, right: minds.arms }
      him({ ...pose, squash: bows + (minds === undefined || between.phone !== undefined ? 0 : minds.dip) })
      thought(0, 28 + bows, t, aloft)
    } else if (silly.plays !== undefined) {
      // His thought is away meanwhile, and comes back as he puts it all away.
      plays()
      thought(0, 28, t, aloft * (1 - 2 * still))
    } else {
      const { dip, lean, turned, arms, feet, ex, ey, look } = daft(looks, -1)
      const pose = { squash: deeper(dip), lean, left: arms[0], right: arms[1], ex, ey, look, feet: [feet[0], feet[1], feet[0], feet[1]] as const }
      lettingGo(free, BESIDE_HIM, () => (Math.round(turned) === 0 ? him(pose) : turning(turned, pose)))
      silly.draw(into, { x: 0, y: 28 + bows, size: aloft, front: 16, into: still, plain: t })
    }
  } else if (scene === 'done') {
    ;(CHEER.turns[between.cheer ?? 0]?.draw ?? smiles)(t)
  } else if (scene === 'sleep') {
    const breath = t % 30 < 15 ? 0 : 1
    lettingGo(Math.min((t - NODS_OFF) / FALLS, aloft), BESIDE_HIM, () => {
      legs(12, 44)
      stub(8, 36)
      stub(35, 36, true)
      body(12, 28 + breath, 16 - breath)
      // The clock wakes him, if it is his nightcap he sleeps in, and so does news.
      eyes(isNews ? 19 : 16, 32 + breath, isNews || (rung ?? 0) > WAKES_AT ? 'open' : 'shut', 14)
      nightcap(28 + breath, between.cap ?? 0)
    })
    ;[0, 20, 40].forEach(offset => {
      const u = (t + offset) % 60
      const rows = u < 18 ? 3 : 4
      // None of them was on its way before he fell asleep, and they are gone before he is up.
      if (u < 46 && u <= t) letterZ(42 + u * 0.46, zAt(u), u >= 18, rows - Math.min(46 - u, Math.ceil(rows * aloft)), u)
    })
  } else if (scene === 'spent') goodnight(t, cap, cocoa, leaving, (rung ?? 0) > WAKES_AT)
  else if (scene === 'nap') {
    const page = shown?.act === 'zeds' ? shown.t : STILL_PAGE
    const { bed, desk, place } = computerAt(computer)
    napping(bed(isFromRight(hisBeat ?? 0)), desk, place.glass[0], covering((x, y, w, h) => zeds(x, y, w, h, page)), { t, rung, leaving }, between.clock)
  } else if (scene === 'flop') flopped({ t, rung, leaving })
  else if (scene === 'bar') atTheBar({ t, rung, leaving }, guests, between.clock)
  else if (between.arriving?.up !== undefined) {
    // What was on his screen goes down as it was, in the middle of a line or not.
    standsUp(between.arriving.up, between.arriving.t, left => (x, y, w, h) => (left === undefined || left.act === 'zeds' || left.act === 'plan' || left.act === 'lock' || left.act === 'shield' ? resting(x, y, w, h, left) : SCREENS[left.act](x, y, w, h, left.t, crew, undefined, left.way, left.red)))
  } else if (between.arriving !== undefined) arrive(between.arriving.which, between.arriving.t)
  else if (scene === 'compact') compacting(between.press ?? { n: Math.floor(t / ROUND), p: t % ROUND, up: 1, sat: 1 }, batchLine, isCalled)
  else {
    // Standing about, or passing the time with one of his idles.
    const passing = idle === undefined ? undefined : IDLES[idle.which]
    // He looks across at a helper whose work comes to nothing, and at what he left running once it is over or has news.
    const { over, how } = between.leftOn ?? {}
    const isGlad = over !== undefined && over > 5 && how === 'completed'
    if (passing === undefined || idle === undefined) stand(isGlad ? 'happy' : 'open', isCalled ? -3 : isGlad ? 1 : over !== undefined || isNews ? 3 : 0)
    else {
      paint.into = idle.into ?? 1
      // In a window that has become narrower there is less of it.
      passing.draw(idle.t, Math.min(idle.free ?? 0, his))
      paint.into = 1
    }
  }
  paint.lean = 0
  // Over a letter that takes him long.
  if (staged?.thought !== undefined) thoughtAt(hisBeat ?? 0, staged.thought.t, staged.thought.size)
  sew()
  if (note !== undefined) holdNote(note, noteAt)
  if (between.leftOn !== undefined) leftOn(between.leftOn)
  if (between.phone !== undefined) phone(between.phone.t, between.phone.gone)
  // In front of the little terminal, as it is of his monitor. At his computer and at the bar it is drawn with the rest.
  if (between.clock !== undefined && (scene === 'flop' || scene === 'spent' || scene === 'sleep')) clock(between.clock)
  staged?.front?.()
  if (planes.length > 0) {
    paint.origin = paint.drop = 0
    within(0, 0, his + WIDTH, HEIGHT, () => planes.forEach(plane => flying(plane, plane.place ?? helpers.find(({ id }) => id === plane.to)?.place ?? 0, room)))
  }
  Object.assign(paint, { under: 0, clear: paint.line, tips: undefined })

  return paint.parts
}
