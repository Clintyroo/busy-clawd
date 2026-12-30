import { body, CLAY, dressed, ease, GOLD, GRAY, GREEN, HAND, hand, HEIGHT, INK, keys, legs, LINE, MINT, paint, PALE, PAPER, pick, put, r, stub, times, within } from './pixels'
import type { Desk } from './nap'
import type { Kind, Turn } from './repertoire'

/**
 * Claude uses the mouse and the keyboard of the computer. There are three ways to show that, which take turns: a small desktop
 * on his screen, with him at his keyboard as ever, or he has a mouse in his hand, or the pointer itself. For the last two he
 * sits differently at each of his five computers, and that counts as another seat: he goes down and comes up at it, and
 * stays there while he thinks in between. All times are in tenths of a second.
 */

const DESKTOP = '#3f70b8'
const mix = (a: number, b: number, p: number): number => a + (b - a) * p
const clamp = (n: number, from: number, to: number): number => Math.max(from, Math.min(to, n))
const isIn = (t: number, from: number, to: number): boolean => t >= from && t < to
/** How far `t` has got from one moment to the next, from 0 to 1, and the same quicker and quicker. */
const along = (t: number, from: number, to: number): number => clamp((t - from) / (to - from), 0, 1)
const into = (t: number, from: number, to: number): number => along(t, from, to) ** 2
/** Up and down again, once. */
const arc = (t: number, from: number, to: number): number => (t <= from || t >= to ? 0 : Math.sin(((t - from) / (to - from)) * Math.PI))
const popUp = (p: number): number => (p <= 0 ? 0 : 1 + 2.4 * (Math.min(1, p) - 1) ** 3 + 1.4 * (Math.min(1, p) - 1) ** 2)
/** A small picture in whole pixels, a row at a time. */
const picture = (x: number, y: number, rows: readonly string[]): void =>
  rows.forEach((row, j) => {
    for (const run of row.matchAll(/([^.])\1*/g)) put(Math.round(x) + run.index, Math.round(y) + j, run[0].length, 1, run[1] === 'i' ? INK : PAPER)
  })

/** The pointer everyone knows, black with a white edge so that it shows on anything, in three sizes. Its tip is at the top left. */
const SMALL = ['w......', 'ww.....', 'wiw....', 'wiiw...', 'wiiiw..', 'wiiiiw.', 'wiiwwww', 'wwiw...', 'w.www..'] as const
const LARGE = ['ww......', 'wiw.....', 'wiiw....', 'wiiiw...', 'wiiiiw..', 'wiiiiiw.', 'wiiiiiiw', 'wiiiiwww', 'wiiwiiw.', 'wiw.wiiw', 'ww..wwww'] as const
const HUGE = [
  'ww..........', 'wiw.........', 'wiiw........', 'wiiiw.......', 'wiiiiw......', 'wiiiiiw.....', 'wiiiiiiw....', 'wiiiiiiiw...', 'wiiiiiiiiw..',
  'wiiiiiiiiiw.', 'wiiiiiiwwwww', 'wiiiwiiw....', 'wiiwwiiiw...', 'wiw..wiiw...', 'ww...wiiiw..', 'w.....www...',
] as const
type Spot = readonly [x: number, y: number]
/** Somewhere on the way through all of these, each a moment and where it is then, in a small bow. */
const through = (t: number, stops: readonly (readonly [at: number, x: number, y: number])[]): Spot => {
  const next = stops.findIndex(([at]) => t < at)
  const i = next === -1 ? stops.length - 1 : Math.max(1, next)
  const [[from, a, b], [to, c, d]] = [stops[i - 1] ?? [0, 0, 0], stops[i] ?? [0, 0, 0]]
  const p = ease(t, from, to)

  return [mix(a, c, p), mix(b, d, p) - (to - from > 5 ? 2 * Math.sin(p * Math.PI) : 0)]
}
type Glass = readonly [x: number, y: number, w: number, h: number]
const TICK = ['......w', '.....ww', 'w...ww.', 'ww.ww..', '.www...', '..w....'] as const

// ---- A small desktop ----

/** One round: an icon is clicked, a window comes out of it, something is typed there, a button is pressed, and it is gone again. */
const [OPENS, FIELD, TYPES, TYPED, PRESSES, SHUTS, AGAIN] = [11, 23, 27, 44, 53, 56, 62] as const
const ICONS = [GOLD, MINT] as const
/** Whether something is being typed there just then, which he does. */
export const isTypingAt = (way: number, t: number): boolean => way === 0 && isIn(t % AGAIN, TYPES, TYPED)
/** The same in a terminal, with as few pieces as still say it, each of whole dots: an icon, a window with a line and a button, and an arrowhead. */
const coarseDesktop = (x: number, y: number, w: number, h: number, t: number): void => {
  const [n, p, dot] = [Math.floor(t / AGAIN) % ICONS.length, t % AGAIN, paint.isCoarsest ? 4 : 2]
  const icon = y + 2 + n * 8
  const [left, top, wide, tall] = [x + 12, y + 2, w - 14, h - 8]
  const isOpen = isIn(p, OPENS + 2, SHUTS + 2)
  r(x, y, w, h, DESKTOP)
  ICONS.forEach((color, i) => r(x + 2, y + 2 + i * 8, 6, 4, color))
  if (isOpen) {
    r(left, top, wide, tall, PAPER)
    r(left + 2, top + 4, Math.max(2, Math.round((wide - 6) * along(p, TYPES, TYPED))), dot, isIn(p, FIELD, SHUTS + 2) ? CLAY : LINE)
    r(left + wide - 8, top + tall - 6, 6, 4, p > PRESSES - 1 ? INK : GREEN)
  }
  const rest = [x + w - 12, y + h - 10] as const
  const field = [left + 4, top + 4 + dot * 2] as const
  const press = [left + wide - 6, top + tall - 2] as const
  const [a, b] = through(p, [[0, ...rest], [8, x + 8, icon + 4], [15, x + 8, icon + 4], [FIELD, ...field], [TYPED, ...field], [PRESSES - 2, ...press], [SHUTS, ...press], [AGAIN, ...rest]])
  within(x, y, x + w, y + h, () => times(3, i => r(2 * Math.round(a / 2), dot * Math.round(b / dot) + i * dot, 2 + i * 2, dot, INK)))
}
const desktop = (x: number, y: number, w: number, h: number, t: number): void => {
  if (paint.isCoarse) return coarseDesktop(x, y, w, h, t)
  const [n, p] = [Math.floor(t / AGAIN) % ICONS.length, t % AGAIN]
  r(x, y, w, h, DESKTOP)
  r(x, y + h - 3, w, 3, '#26343c')
  times(3, i => r(x + 2 + i * 4, y + h - 2, 2, 1, pick([PALE, GOLD, MINT], i)))
  const icon = (i: number): Spot => [x + 2, y + 2 + i * 7]
  ICONS.forEach((color, i) => {
    const [a, b] = icon(i)
    if (i === n && isIn(p, OPENS - 2, SHUTS + 3)) r(a - 1, b - 1, 7, 7, '#85a9de')
    r(a, b, 5, 5, color)
  })
  // The window grows out of its icon, and goes back into it.
  const open = popUp(along(p, OPENS, OPENS + 4)) * (1 - into(p, SHUTS, SHUTS + 4))
  const [ix, iy] = icon(n)
  const [wide, tall] = [w - 12, h - 8]
  if (open > 0.1) {
    const [a, b, c, d] = [mix(ix, x + 10, open), mix(iy, y + 2, open), mix(5, wide, open), mix(5, tall, open)]
    r(a, b, c, d, PAPER)
    r(a, b, c, Math.min(3, d), PALE)
    if (open >= 1) {
      r(a + c - 3, b + 1, 1, 1, CLAY)
      // A field that something is typed into, and a button.
      r(a + 2, b + 5, c - 4, 4, isIn(p, FIELD + 1, PRESSES) ? INK : LINE)
      r(a + 3, b + 6, c - 6, 2, PAPER)
      const long = Math.round((c - 8) * along(p, TYPES, TYPED))
      if (long > 0) r(a + 3, b + 6, long, 2, CLAY)
      if (isIn(p, FIELD + 1, PRESSES) && (isIn(p, TYPES, TYPED) || p % 6 < 3)) r(a + 4 + long, b + 6, 1, 2, INK)
      r(a + c - 10, b + d - 6, 8, 4, p > PRESSES - 1 ? '#1d5a40' : GREEN)
    }
  }
  const rest = [x + w - 12, y + h - 13] as const
  const [fx, fy, bx, by] = [x + 23, y + 8, x + w - 9, y + tall - 3]
  const [px, py] = through(p, [[0, ...rest], [8, ix + 2, iy + 2], [15, ix + 2, iy + 2], [FIELD, fx, fy], [TYPED, fx, fy], [PRESSES - 2, bx, by], [SHUTS, bx, by], [AGAIN, ...rest]])
  const click = Math.round(arc(p, 8.5, OPENS) + arc(p, FIELD, FIELD + 2.4) + arc(p, PRESSES - 1.5, PRESSES + 1))
  within(x, y, x + w, y + h, () => picture(px + click, py + click, SMALL))
}

// ---- The mouse in his hand ----

/** Four tiles are clicked, one after another, and then the next four come in. */
const CLICKS = [8, 21, 34, 47] as const
const [COMES_IN, NEXT_FOUR] = [51, 62] as const
const clickAt = (t: number): number => CLICKS.reduce((sum, at) => sum + arc(t % NEXT_FOUR, at - 1, at + 1.5), 0)
const tileAt = ([x, y, w, h]: Glass, i: number): readonly [number, number, number, number] => {
  const [wide, tall] = [(w - 6) / 2, (h - 6) / 2]

  return [x + 2 + (i % 2) * (wide + 2), y + 2 + Math.floor(i / 2) * (tall + 2), wide, tall]
}
/** Where the pointer is. */
const aimAt = (glass: Glass, t: number): Spot => {
  const aims = CLICKS.map((at, i) => {
    const [a, b, wide, tall] = tileAt(glass, i)
    return [at, a + wide / 2, b + tall / 2 - 2] as const
  })
  const [, a = 0, b = 0] = aims[0] ?? []

  return through(t % NEXT_FOUR, [[0, a + 6, b + 9], ...aims.flatMap(([at, x, y]) => [[at - 1, x, y] as const, [at + 3, x, y] as const]), [NEXT_FOUR, a + 6, b + 9]])
}
const tiles = (x: number, y: number, w: number, h: number, t: number): void => {
  const p = t % NEXT_FOUR
  const goes = (w + 2) * ease(p, COMES_IN, NEXT_FOUR - 1)
  r(x, y, w, h, DESKTOP)
  within(x, y, x + w, y + h, () => {
    ;[0, 1].forEach(next => times(4, i => {
      const [a, b, wide, tall] = tileAt([x, y, w, h], i)
      const clicked = CLICKS[i] ?? 0
      const [isDone, dips] = [next === 0 && p >= clicked + 1, next === 0 ? arc(p, clicked - 0.5, clicked + 2.5) : 0]
      const left = Math.round(a - goes + next * (w + 2))
      r(left + dips, b + dips, wide - 2 * dips, tall - 2 * dips, isDone ? GREEN : PAPER)
      if (isDone) return picture(left + Math.floor((wide - 7) / 2), b + Math.floor((tall - 6) / 2), TICK)
      r(left + 2, b + 3, wide - 5, 1, LINE)
      r(left + 2, b + 6, wide - 8, 1, LINE)
    }))
    const [px, py] = aimAt([x, y, w, h], t)
    const click = Math.round(clickAt(t))
    picture(px + click, py + click, LARGE)
  })
}

// ---- The pointer in his hand ----

/** He pokes at one box after another, and the list moves up to the next. */
const [POKES, MOVES_ON, NEXT_BOX] = [6, 9, 14] as const
const ROW = 8
/** How far down the screen the box is that he pokes at: at the top of a low one, or the pointer would be behind the message box. */
const boxAt = ([, y, , h]: Glass): number => y + (h === 26 ? 12 : h < 20 ? 2 : 8)
const list = (x: number, y: number, w: number, h: number, t: number): void => {
  const gone = Math.floor(t / NEXT_BOX) + ease(t % NEXT_BOX, MOVES_ON, NEXT_BOX - 1)
  const isPoked = t % NEXT_BOX >= POKES
  r(x, y, w, h, PAPER)
  within(x, y, x + w, y + h, () =>
    times(7, j => {
      const i = Math.floor(gone) - 2 + j
      const top = boxAt([x, y, w, h]) + Math.round((i - gone) * ROW)
      const now = Math.floor(t / NEXT_BOX)
      const isDone = i < now || (i === now && isPoked)
      const dips = i === now && isIn(t % NEXT_BOX, POKES, POKES + 2) ? 1 : 0
      r(x + 2 + dips, top + dips, 7 - 2 * dips, 6 - 2 * dips, isDone ? GREEN : LINE)
      if (!isDone) r(x + 3, top + 1, 5, 4, PAPER)
      else if (dips === 0) picture(x + 2, top + 1, ['.....w', 'w...ww', 'ww.ww.', '.www..'])
      // One that is half off the screen would run into its frame.
      if (top + 5 < y + h) r(x + 13, top + 2, pick([15, 11, 16, 13, 9], i + 5), 2, isDone ? PALE : GRAY)
    }))
}
/** How far up he has the pointer: back a little, and then right at the box. */
const pokeAt = (t: number): number => {
  const p = t % NEXT_BOX

  return 4 * (into(p, POKES - 1.5, POKES) - ease(p, POKES + 1.5, POKES + 4)) - 1.5 * arc(p, POKES - 5, POKES - 0.5)
}

// ---- All of them ----

/**
 * One of the ways. `screen` is what there is to see, `round` how long until it begins again, and `calm` the moments in it when
 * nothing is left half done: he gets to the next of those before he does something else, and goes on from there.
 */
type Way = Turn & { screen: (x: number, y: number, w: number, h: number, t: number) => void; round: number; calm: readonly number[] }
export const MOUSE: Kind<Way> = {
  id: 'mouse',
  title: 'Mouse and keyboard',
  when: 'While Claude uses your computer',
  turns: [
    { id: 'desktop', name: 'A small desktop', still: 46, screen: desktop, round: AGAIN, calm: [0, 16, 26, 45] },
    { id: 'hand', name: 'With the mouse in his hand', isInApp: true, still: 25, screen: tiles, round: NEXT_FOUR, calm: [0, 11, 24, 37] },
    { id: 'pointer', name: 'With the pointer in his hand', isInApp: true, still: 7.5, screen: list, round: NEXT_BOX, calm: [0] },
  ],
}
const wayAt = (way = 0): Way => pick(MOUSE.turns as readonly [Way, ...Way[]], way)
export const mouseScreen = (x: number, y: number, w: number, h: number, t: number, way?: number): void => wayAt(way).screen(x, y, w, h, t)
/** Where that screen can stop, from `t` on. */
export const mouseRest = (t: number, way?: number): number => {
  const { round, calm } = wayAt(way)
  const began = Math.floor(t / round) * round

  return began + (calm.find(at => began + at >= t) ?? round)
}
/** The ones that take a seat of their own, or nothing for him at his keyboard as ever. */
export const seatFor = (way: number | undefined): number | undefined => (way === undefined || way % MOUSE.turns.length === 0 ? undefined : way)

/**
 * How he sits: at which of the five computers, whose `glass` that is and what there is of it without him, how far his hands have
 * gone down for something else, and what draws his eyes for a place on him.
 */
export type Seated = { computer: number; glass: Glass; behind: () => void; desk: Desk; low: readonly [number, number]; watch: (left: number, y: number) => void }
const MAT = '#33443c'
/** What it lies on, right on the message box. */
const mat = (x: number, w: number): void => r(x, 46 - paint.under, w, 2, MAT)
/** A mouse, as far down as it is pressed. */
const mouse = (x: number, down: number): void => {
  const top = 42 - paint.under
  r(x, top + down, 9, 4 - down, PALE)
  r(x - 1, top + 1 + down, 11, 3 - down, PALE)
  r(x + 6, top + down, 1, 2, GRAY)
}
/** Whether the mouse is on his left there, as his other hand is on the keys. */
export const isOnLeft = (way: number, computer: number): boolean => seatFor(way) === 1 && computer === 0
/** What lies there without him: some of it behind him, and the rest in front of him. */
type Lying = { back: () => void; front: () => void }
/** How far his hand has gone along with the pointer, as far as it can reach, and how far down the button is. */
const handAt = (glass: Glass, t: number): readonly [mx: number, my: number, down: number] => {
  const [px, py] = aimAt(glass, t)

  return [Math.round(((px - glass[0]) / glass[2] - 0.4) * 5), Math.max(0, Math.round(((py - glass[1]) / glass[3] - 0.4) * 2)), Math.round(clickAt(t))]
}
/** Which hand of his is on the mouse or the pointer, the right one in the picture or the left: where that is, and where the arm it is on. */
export type Grip = { isRight: boolean; arm: Spot; hand: Spot }
type There = Pick<Seated, 'computer' | 'glass' | 'desk'>
/** How he has the mouse. On the large one he rides, and has no hand on it. */
const mouseGrip = ({ computer, glass }: There, t: number): Grip | undefined => {
  const [mx, my, down] = handAt(glass, t)
  const y = 38 - paint.under + down
  if (computer === 0) return { isRight: false, arm: [8, 37], hand: [clamp(mx, -1, 1) + 5, y] }
  if (computer === 1) return undefined
  if (computer === 2) return { isRight: true, arm: [35, 34 + my], hand: [36 + mx, y] }
  if (computer === 3) return { isRight: true, arm: [33, 35 + my], hand: [37 + mx, y] }

  // That arm is behind his laptop, as far down as his hand beside it.
  return { isRight: true, arm: [33, y], hand: [39 + mx, y] }
}
/** Has that hand there, or as far down from there as it has gone for something else. */
const holds = (grip: Grip | undefined, low: Seated['low']): void => {
  if (grip !== undefined) hand(grip.hand[0], grip.hand[1] + low[grip.isRight ? 1 : 0])
}
const reaches = (grip: Grip | undefined): void => {
  if (grip !== undefined) stub(...grip.arm, grip.isRight)
}
const mouseThere = ({ computer, glass, desk }: There, t: number): Lying => {
  const [mx, , down] = handAt(glass, t)
  const back = (): void => {
    if (computer === 0) {
      // His other hand is on the keys, so the mouse is on this side.
      desk.keys()
      mat(-9, 20)
    } else if (computer === 1) {
      // As large as his keyboard there: he rides on it, and its front button goes down with its wheel.
      const x = 1 + mx
      r(x + 3, 40, 26, 2, PALE)
      r(x + 1, 42, 28, 2, PALE)
      r(x, 44, 29, 2, PALE)
      r(x + 33, 38 + down, 4, 4, GRAY)
      r(x + 30, 40 + down, 7, 2 - down, PALE)
      r(x + 30, 41 + down, 9, 3 - down, PALE)
      r(x + 30, 44, 10, 2, PALE)
      r(x, 46 - paint.under, 40, 2, GRAY)
      // Its cable goes to the foot of the screen.
      r(x + 40, 45 - paint.under, 53 - x - 40, 1, GRAY)
    } else if (computer === 3) mat(33, 18)
  }
  const front = (): void => {
    if (computer === 0) mouse(clamp(mx, -1, 1), down)
    else if (computer === 2) {
      // The keyboard is out of the way.
      r(0, 42, 27, 4, PALE)
      r(0, Math.min(46, HEIGHT - 1 - paint.under), 27, 2, GRAY)
      keys(3, 43, 6, 4)
      mat(30, 19)
      mouse(35 + mx, down)
    } else if (computer === 3) mouse(36 + mx, down)
    else if (computer === 4) {
      desk.keys()
      mat(36, 20)
      mouse(38 + mx, down)
    }
  }

  return { back, front }
}
const withMouse = ({ computer, glass, behind, desk, low, watch }: Seated, t: number): void => {
  const [mx, my, down] = handAt(glass, t)
  const grip = mouseGrip({ computer, glass, desk }, t)
  const { back, front } = mouseThere({ computer, glass, desk }, t)
  behind()
  back()
  if (computer === 0) {
    legs(12, 44)
    reaches(grip)
    stub(35, 35, true)
    body(12, 27, 17)
    hand(39, 35 + low[1])
    watch(19, 31)
    front()
    holds(grip, low)
  } else if (computer === 1) {
    legs(6 + mx, 36)
    stub(2 + mx, 28 - my)
    stub(29 + mx, 28 - my, true)
    body(6 + mx, 20 + down, 16 - down)
    watch(13 + mx, 24 + down)
  } else if (computer === 2) {
    stub(8, 32)
    reaches(grip)
    body(12, 23, 20)
    watch(19, 27)
    front()
    hand(8, 36 + low[0])
    holds(grip, low)
  } else if (computer === 3) {
    stub(6, 36)
    reaches(grip)
    body(10, 28, 18)
    r(12, 46, 5, 2, HAND)
    r(27, 46, 5, 2, HAND)
    watch(17, 32)
    front()
    holds(grip, low)
  } else {
    Object.assign(paint, { lid: 32, isAside: true })
    body(10, 20, 14)
    Object.assign(paint, { lid: undefined, isAside: false })
    watch(15, 24)
    front()
    dressed.hold?.(2, 41 - paint.under + low[0])
    hand(2, 41 - paint.under + low[0])
    holds(grip, low)
  }
}
/** The top of him, how tall he is there, and how far his keyboard or his laptop is moved along so that he is right up against his screen. */
const AT_SCREEN = [[27, 17, 0], [20, 16, 0], [23, 20, 4], [28, 18, 0], [20, 14, 3]] as const
/** How far he is from where he is at that computer otherwise. */
export const movedTo = (way: number | undefined, computer: number, glass: Glass): number => (seatFor(way) === 2 ? glass[0] - 27 - ([12, 6, 12, 10, 10][computer] ?? 12) : 0)
/** Where the tip of the pointer is: at the box. */
const tipAt = (glass: Glass, t: number): Spot => [glass[0] + 3, boxAt(glass) + 6 - Math.round(pokeAt(t))]
/** How he has the pointer: by its lower corner. */
const pointerGrip = ({ computer, glass }: There, t: number): Grip => {
  const [y, h] = AT_SCREEN[computer] ?? AT_SCREEN[0]
  const [tipX, tipY] = tipAt(glass, t)
  // As far down as his arm goes: his screen may be lower than he is, see `placeAt`.
  const grip = Math.min(11, y + h - 3 - boxAt(glass) - 6)
  const holds = Math.min(tipY + grip, 44)

  return { isRight: true, arm: [tipX - 7, Math.min(holds, y + h - 5)], hand: [tipX - 3, holds] }
}
const pointerThere = ({ computer, glass, desk }: There, t: number, down = 0): Lying => {
  const [, , along] = AT_SCREEN[computer] ?? AT_SCREEN[0]
  const [tipX, tipY] = tipAt(glass, t)
  const keyboard = (): void => {
    const { origin } = paint
    paint.origin += along
    desk.keys()
    paint.origin = origin
  }

  return {
    back: () => (computer === 0 || computer === 1 ? keyboard() : undefined),
    front: () => {
      if (computer === 2 || computer === 4) keyboard()
      picture(tipX, tipY + down, HUGE)
    },
  }
}
const withPointer = ({ computer, glass, behind, desk, low, watch }: Seated, t: number): void => {
  const [y, h] = AT_SCREEN[computer] ?? AT_SCREEN[0]
  const [tipX] = tipAt(glass, t)
  const x = tipX - 30
  // For something else it all goes down out of sight.
  const down = 3 * low[1]
  const grip = pointerGrip({ computer, glass, desk }, t)
  const { back, front } = pointerThere({ computer, glass, desk }, t, down)
  behind()
  back()
  if (computer === 0) legs(x, 44)
  if (computer === 1) legs(x, 36)
  stub(x - 4, y + 9)
  reaches(grip)
  if (computer === 4) Object.assign(paint, { lid: 32, isAside: true })
  body(x, y, h)
  if (computer === 4) Object.assign(paint, { lid: undefined, isAside: false })
  if (computer === 3) [2, 17].forEach(q => r(x + q, 46, 5, 2, HAND))
  watch(x + 7, y + 4)
  front()
  if (computer === 4) dressed.hold?.(5, 41 - paint.under + low[0])
  if (computer === 2 || computer === 4) hand(computer === 2 ? x - 4 : 5, (computer === 2 ? 36 : 41 - paint.under) + low[0])
  holds(grip, [0, down])
}
/** Him at it, `t` into what is on his screen. */
export const atMouse = (way: number, seated: Seated, t: number): void => (seatFor(way) === 2 ? withPointer : withMouse)(seated, t)
/** What he leaves there as he gets up, and finds there again: the keyboard as it is then, and the mouse or the pointer. It goes down and comes up with his desk. */
export const withoutHim = (way: number, there: There, t: number): Lying => (seatFor(way) === 2 ? pointerThere : mouseThere)(there, t)
/** Where his hand goes to for that as he sits down, and where it leaves from as he gets up. */
export const gripAt = (way: number, there: There, t: number): Grip | undefined => (seatFor(way) === 2 ? pointerGrip : mouseGrip)(there, t)
