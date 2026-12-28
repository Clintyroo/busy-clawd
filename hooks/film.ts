import type { Part } from './pixels'

/**
 * An animation of his as one picture that plays by itself, over and over: a strip with every moment of it, one below the other, that goes
 * by behind the frame, as a film does. It is an SVG like any other, and whatever shows it plays it. So nothing is drawn twice, and no
 * clock runs here for it. What never changes lies still under the strip, and two moments that look the same are on it once.
 */

/** Part of a drawing: from where, how wide and how high, in his pixels. */
export type View = readonly [x: number, y: number, w: number, h: number]
/**
 * What there is to see of an animation: `moments` by its own time, one for each picture, and for how many more of them the last one stays
 * before it all begins again. `still` is the moment that says best what it is. There are ten pictures a second, or `pace`.
 */
export type Reel = { moments: readonly number[]; rests: number; still: number; pace?: number }
const PACE = 10

/** Everything is drawn in halves of his pixels, so that is what it is worked out in: the color of each dot by its number, and 0 for none. */
type Dots = Uint8Array
const dotsOf = (parts: readonly Part[], [left, top, wide, high]: View, inks: Map<string, number>): Dots => {
  const [across, down] = [wide * 2, high * 2]
  const dots = new Uint8Array(across * down)
  for (const [x, y, w, h, color] of parts) {
    const ink = inks.get(color) ?? inks.size + 1
    inks.set(color, ink)
    const [from, to] = [Math.max(0, (x - left) * 2), Math.min(across, (x + w - left) * 2)]
    const end = Math.min(down, (y + h - top) * 2)
    if (from < to) for (let j = Math.max(0, (y - top) * 2); j < end; j++) dots.fill(ink, j * across + from, j * across + to)
  }

  return dots
}
/** All that look different, and which of them there is to see at each moment. */
const sorted = (all: readonly Dots[]): { cells: readonly Dots[]; order: readonly number[] } => {
  const cells: Dots[] = []
  const known = new Map<number, number[]>()
  const order = all.map(dots => {
    let sum = 0
    for (let i = 0; i < dots.length; i++) sum = (Math.imul(sum, 31) + (dots[i] ?? 0)) | 0
    const alike = known.get(sum) ?? []
    known.set(sum, alike)
    const same = alike.find(at => cells[at]?.every((ink, i) => ink === dots[i]))
    if (same !== undefined) return same
    alike.push(cells.length)

    return cells.push(dots) - 1
  })

  return { cells, order }
}
/** What can lie still under all of them: wherever there always is something, the color that it mostly has. */
const groundOf = (cells: readonly Dots[], inks: number): Dots => {
  const ground = new Uint8Array(cells[0]?.length ?? 0)
  const many = new Uint16Array(inks + 1)
  for (let i = 0; i < ground.length; i++) {
    many.fill(0)
    for (const dots of cells) many[dots[i] ?? 0] = (many[dots[i] ?? 0] ?? 0) + 1
    if (many[0] === 0) ground[i] = many.indexOf(Math.max(...many))
  }

  return ground
}

/** One line for every piece, as thick as that is high, by its color and how high it is. */
type Lines = Map<number, Map<number, { d: string; x: number; y: number }>>
/** From where one ends to where the next begins, which is mostly near. A minus needs no space before it. */
const lineTo = (lines: Lines, ink: number, x: number, y: number, long: number, high: number): void => {
  const its = lines.get(ink) ?? new Map<number, { d: string; x: number; y: number }>()
  lines.set(ink, its)
  const line = its.get(high) ?? { d: `M0 ${high / 2}`, x: 0, y: 0 }
  its.set(high, line)
  line.d += `m${x - line.x}${y < line.y ? '' : ' '}${y - line.y}h${long}`
  Object.assign(line, { x: x + long, y })
}
/**
 * Draws all that isn't as it should be yet over what there `is`, `down` from the top. The color there is most of goes first, and right on
 * under whatever comes over it, so that his body stays one piece while his eyes move about on it.
 */
const drawOver = (lines: Lines, is: Dots, dots: Dots, ranks: readonly number[], across: number, down: number): void => {
  const rank = new Uint8Array(ranks.length + 1)
  ranks.forEach((ink, i) => (rank[ink] = i + 1))
  const rows = dots.length / across
  ranks.forEach((ink, i) => {
    // The same run in one row after another is one piece. Each is known by its two ends, and has the row it began in.
    let above = new Map<number, number>()
    for (let j = 0; j <= rows; j++) {
      const here = new Map<number, number>()
      const [first, last] = [j * across, j < rows ? (j + 1) * across : 0]
      for (let at = first; at < last; at++) {
        if (dots[at] !== ink || is[at] === ink) continue
        let end = at + 1
        for (let next = end; next < last && (dots[next] === ink || ((rank[dots[next] ?? 0] ?? 0) > i + 1 && is[next] !== dots[next])); next++) if (dots[next] === ink) end = next + 1
        is.fill(ink, at, end)
        const run = (at - first) * 4096 + end - first
        here.set(run, above.get(run) ?? j)
        at = end - 1
      }
      above.forEach((from, run) => {
        if (!here.has(run)) lineTo(lines, ink, run >> 12, down + from, (run & 4095) - (run >> 12), j - from)
      })
      above = here
    }
  })
}
const pathsOf = (lines: Lines, ranks: readonly number[], colors: readonly string[]): string =>
  ranks.flatMap(ink => [...(lines.get(ink) ?? [])].map(([high, { d }]) => `<path stroke="${colors[ink - 1]}" stroke-width="${high}" d="${d}"/>`)).join('')

/** The most characters there may be to one. The app takes twice as many, and none of his own needs all of these. */
export const MOST = 65_000
/** One that is too long loses every other picture, and takes just as long. */
const thinned = ({ moments, rests, still, pace = PACE }: Reel): Reel => ({ moments: moments.filter((_, i) => i % 2 === 0), rests: rests / 2, still, pace: pace / 2 })
const round = (n: number): number => Math.round(n * 1000) / 1000

const svgOf = (across: number, down: number, inside: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${across} ${down}" shape-rendering="crispEdges" fill="none">${inside}</svg>`
/** The colors by their numbers, the one there is most of first. */
const ranked = (cells: readonly Dots[], colors: number): number[] => {
  const areas = new Uint32Array(colors + 1)
  for (const dots of cells) for (let i = 0; i < dots.length; i++) areas[dots[i] ?? 0] = (areas[dots[i] ?? 0] ?? 0) + 1

  return Array.from({ length: colors }, (_, i) => i + 1).sort((one, other) => (areas[other] ?? 0) - (areas[one] ?? 0))
}
/** One moment alone, as a picture that never moves. */
export const stillOf = (parts: readonly Part[], view: View): string => {
  const numbers = new Map<string, number>()
  const dots = dotsOf(parts, view, numbers)
  const [lines, ranks, across]: [Lines, number[], number] = [new Map(), ranked([dots], numbers.size), view[2] * 2]
  drawOver(lines, new Uint8Array(dots.length), dots, ranks, across, 0)

  return svgOf(across, view[3] * 2, pathsOf(lines, ranks, [...numbers.keys()]))
}

/** The picture that `plays`, which stands still for whoever asked for less motion, and the one that `always` does. */
export type Film = { plays: string; always: string }
/** What there is to see through `view` as `draw` has it, made into such a picture. */
export const filmOf = (draw: (moment: number) => readonly Part[], reel: Reel, view: View): Film => {
  const { moments, rests, still, pace = PACE } = reel
  const numbers = new Map<string, number>()
  const { cells, order } = sorted([...moments, still].map(moment => dotsOf(draw(moment), view, numbers)))
  const colors = [...numbers.keys()]
  const [across, down] = [view[2] * 2, view[3] * 2]
  const ranks = ranked(cells, colors.length)
  const ground = groundOf(cells, colors.length)
  const [under, strip]: [Lines, Lines] = [new Map(), new Map()]
  drawOver(under, new Uint8Array(ground.length), ground, ranks, across, 0)
  cells.forEach((dots, i) => drawOver(strip, ground.slice(), dots, ranks, across, i * down))
  const lasts = moments.length + rests
  const at = (cell = 0): string => `transform:translateY(${-cell * down}px)`
  const stops = moments.map((_, i) => (i > 0 && order[i] === order[i - 1] ? '' : `${round((100 * i) / lasts)}%{${at(order[i])}}`)).join('')
  const film = (rule: string): string =>
    svgOf(across, down, `<style>@keyframes a{${stops}}g{animation:a ${round(lasts / pace)}s step-end infinite}${rule}</style>${pathsOf(under, ranks, colors)}<g>${pathsOf(strip, ranks, colors)}</g>`)
  const plays = film(`@media(prefers-reduced-motion:reduce){g{animation:none;${at(order.at(-1))}}}`)

  return plays.length > MOST && moments.length > 2 ? filmOf(draw, thinned(reel), view) : { plays, always: film('') }
}
