import { ACCESSORIES, CLOTHES, HATS, inkOf, NECK, onFront, piecesIn, pictureIn, sleeve } from './costumes'
import type { Accessory, Clothes, Hat } from './costumes'
import { COLLAR, isOwn, WIDE } from './format'
import type { Costume, OwnAccessory, OwnClothes, OwnHat, Rows } from './format'
import { INK, isBack, LINE, paint, PAPER, put, r, thin, within } from './pixels'
import type { View } from './pixels'
import { refit, WARDROBE } from './wardrobe'

/**
 * Makes something to wear of a costume that somebody spelled out in a file. It hangs in the wardrobe with the others, and is
 * worn, scheduled and kept like any of them. All that the others say for themselves, such as how much room there is for his
 * eyes, is worked out from the picture here.
 */

type Colors = Costume['colors']
const drawn = (rows: Rows, colors: Colors): ((x: number, y: number) => void) => pictureIn(rows, letter => inkOf(letter, colors) ?? INK)
const wideOf = (rows: Rows): number => rows[0]?.length ?? 0
const nothing = (): void => undefined
/** The letter there is most of in it. */
const mostOf = (rows: Rows): string => {
  const many = new Map<string, number>()
  for (const letter of rows.join('').replaceAll('.', '')) many.set(letter, (many.get(letter) ?? 0) + 1)

  return [...many].sort(([, one], [, other]) => other - one)[0]?.[0] ?? 'k'
}

/**
 * What a picture leaves of his face, whose top left is `left` pixels and `top` rows from that of his head: the hole that his
 * eyes are in, or nothing if there is none, or no edge to it. Then they are simply in front of it.
 */
const holeIn = (rows: Rows, left: number, top: number): View | undefined => {
  const isFree = (x: number, y: number): boolean => (rows[y - top]?.[x - left] ?? '.') === '.'
  const [FROM, TO, CHIN] = [6, 18, 16] as const
  const isRowFree = (y: number): boolean => Array.from({ length: TO - FROM }, (_, i) => FROM + i).every(x => isFree(x, y))
  // From the row in the middle of his eyes, or the nearest one below that is free, up and down as far as it goes.
  const middle = [5, 6, 7, 8, 9].find(isRowFree)
  if (middle === undefined) return undefined
  let [high, low] = [middle, middle + 1]
  while (high > 0 && isRowFree(high - 1)) high -= 1
  while (low < CHIN && isRowFree(low)) low += 1
  if (low - high < 4) return undefined
  const isColumnFree = (x: number): boolean => Array.from({ length: low - high }, (_, i) => high + i).every(y => isFree(x, y))
  let [from, to]: [number, number] = [FROM, TO]
  while (from > 0 && isColumnFree(from - 1)) from -= 1
  while (to < WIDE && isColumnFree(to)) to += 1

  return from === 0 && to === WIDE && high === 0 && low === CHIN ? undefined : [from, to, low === CHIN ? Infinity : low, high]
}

/**
 * A hood or a helmet from behind, unless somebody spelled that out: closed over his head, in the color there is most of. It is one if
 * his face looks out of it, with some of it above his eyes and to both sides.
 */
const closed = (rows: Rows, down: number, view: View | undefined): Rows => {
  const [from, to, , high = 0] = view ?? [0, WIDE, 0]
  if (from === 0 || to === WIDE || high === 0) return rows

  return rows.map((row, i) => (i < rows.length - down ? row : row.replace(/[^.].*[^.]/, inside => mostOf(rows).repeat(inside.length))))
}
const hatFrom = (name: string, colors: Colors, { picture, back, down }: OwnHat): Hat => {
  const left = Math.floor((WIDE - wideOf(picture)) / 2)
  const top = down - picture.length
  const view = holeIn(picture, left, top)
  const [front, behind] = [drawn(picture, colors), drawn(back ?? closed(picture, down, view), colors)]

  return { name, icon: nothing, draw: (x, y) => (isBack() ? behind : front)(x + left, y + top), ...(view !== undefined && { view }) }
}

/** How many rows there are for as far as he ever stretches. */
const STRETCHED = 24
/** Down to the ground: the last row goes on. */
const longer = (rows: Rows): Rows => [...rows, ...Array<string>(STRETCHED).fill(rows[rows.length - 1] ?? '')]
const clothesFrom = (name: string, colors: Colors, { picture, back, up, sleeves }: OwnClothes): Clothes => {
  const out = (wideOf(picture) - WIDE) / 2
  const top = COLLAR - up
  /** White has its edge inside, along his sides: around him there is no room for one. */
  const isWhite = (letter: string | undefined): boolean => letter === 'w' && inkOf('w', colors) === PAPER
  const cut = (rows: Rows, from: number, to: number): Rows => longer(rows).map(row => row.slice(from, to).replaceAll('w', isWhite('w') ? 'W' : 'w'))
  const body = cut(picture, out, out + WIDE)
  const front = drawn(body, colors)
  // What reaches past his sides stays where it is as he turns.
  const [before, after] = [drawn(cut(picture, 0, out), colors), drawn(cut(picture, out + WIDE, out * 2 + WIDE), colors)]
  // With no hole in it, it goes all the way round him, in the color it has at his sides.
  const color = body.some(row => row.includes('.')) ? undefined : inkOf(mostOf(body.slice(0, picture.length).map(row => `${row[0] ?? ''}${row[WIDE - 1] ?? ''}`)), colors)
  const behind = back === undefined ? undefined : drawn(cut(back, out, out + WIDE), colors)
  const whites = (rows: Rows) => [out, out + WIDE - 1].map((at, side) => ({ side, pieces: piecesIn(longer(rows).map(row => (isWhite(row[at]) ? 'l' : '.'))) }))
  const [edges, edgesBehind] = [whites(picture), whites(back ?? picture)]
  /** And along the hem, wherever the last row is white. */
  const hemOf = (rows: Rows) => piecesIn([[...(rows[rows.length - 1] ?? '').slice(out, out + WIDE)].map(letter => (isWhite(letter) ? 'l' : '.')).join('')])
  const [hem, hemBehind] = [hemOf(picture), hemOf(back ?? picture)]
  const [{ [out]: edge = '.' } = '.'] = picture
  const letter = sleeves ?? (edge === '.' ? '' : edge)
  const arm = letter === '' ? undefined : sleeve(isWhite(letter) ? 'w' : 'W', undefined, inkOf(letter, colors))
  const view = up === 0 ? undefined : (holeIn(picture, -out, top) ?? ([0, WIDE, Infinity] as const))

  return {
    name,
    icon: nothing,
    ...(arm !== undefined && { arm }),
    ...(view !== undefined && { view }),
    body: (x, y, h) => {
      if (out > 0) {
        within(x - out, y + top, x + WIDE + out, y + h, () => {
          before(x - out, y + top)
          after(x + WIDE, y + top)
        })
      }
      within(x, y + top, x + WIDE, y + h, () => {
        if (isBack() || paint.turned !== 0) {
          if (color !== undefined) r(x, y + top, WIDE, h, color)
          if (isBack()) behind?.(x, y + top)
        }
        if (!isBack()) front(x + paint.turned, y + top)
        if (paint.turned === 0 || isBack()) (isBack() ? hemBehind : hem).forEach(one => put(x + one.x, y + h - thin(), one.w, thin(), LINE))
        if (out > 0) return
        ;(isBack() ? edgesBehind : edges).forEach(({ side, pieces }) => pieces.forEach(one => put(side === 0 ? x : x + WIDE - thin(), y + top + one.y, thin(), one.h, LINE)))
      })
    },
  }
}

/** How far apart his eyes are as he stands. A little less at some of his computers. */
const APART = 14
const accessoryFrom = (name: string, colors: Colors, { on, picture, down }: OwnAccessory): Accessory => {
  const [wide, high] = [wideOf(picture), picture.length]
  const all = drawn(picture, colors)
  const its = { name, icon: nothing }
  switch (on) {
    case 'eyes': {
      // Half of it goes with each eye, so that a pair of glasses fits however far apart they are.
      const half = Math.ceil(wide / 2)
      const [left, right] = [drawn(picture.map(row => row.slice(0, half)), colors), drawn(picture.map(row => row.slice(half)), colors)]
      const top = 2 + down - Math.floor(high / 2)

      return {
        ...its,
        // Lower than that it is where he opens his mouth.
        ...(top + high > 7 && { isOnMouth: true }),
        face: (x, y, gap) => {
          const at = x + APART / 2 + 1 - Math.floor(wide / 2)
          left(at, y + top)
          right(at + half + gap - APART, y + top)
        },
      }
    }
    case 'nose':
      return { ...its, isOnMouth: true, face: (x, y, gap) => all(Math.round(x + gap / 2 + 1 - wide / 2), y + 4 + down) }
    case 'neck': {
      const left = Math.floor((WIDE - wide) / 2)

      return { ...its, ...NECK, view: [0, WIDE, COLLAR - 1 + Math.min(0, down)], body: (x, y) => onFront(x, at => all(at + left, y + COLLAR - 1 + down)) }
    }
    case 'hand': {
      const left = Math.round(-2 - wide / 2)

      return { ...its, view: [Math.max(0, left + wide), WIDE, Infinity], over: (x, _, floor) => all(x + left, floor - high + down) }
    }
    case 'back': {
      const mirrored = drawn(picture.map(row => [...row].reverse().join('')), colors)

      return {
        ...its,
        body: (x, y) => {
          all(x - wide, y + 1 + down)
          mirrored(x + WIDE, y + 1 + down)
        },
      }
    }
  }
}

// ---- Hanging it up ----

type Racks = readonly Record<string, unknown>[]
/** A costume in as many of the racks as it has parts. A mini looks for its things in the lists of `costumes.ts`. */
const RACKS: { hat: Racks; clothes: Racks; accessory: Racks } = { hat: [HATS, WARDROBE.hat], clothes: [CLOTHES, WARDROBE.clothes], accessory: [ACCESSORIES, WARDROBE.accessory] }
/** Has just these of one's own hang there, by their ids. Whatever hung there before and is gone is as if there was nothing in that slot. */
export const hangUp = (costumes: Readonly<Record<string, Costume>>): void => {
  Object.values(RACKS).flat().forEach(rack => Object.keys(rack).filter(isOwn).forEach(id => delete rack[id]))
  for (const [id, { name, colors, hat, clothes, accessory }] of Object.entries(costumes)) {
    const put = (racks: Racks, thing: unknown): void => racks.forEach(rack => (rack[id] = thing))
    if (hat !== undefined) put(RACKS.hat, hatFrom(name, colors, hat))
    if (clothes !== undefined) put(RACKS.clothes, clothesFrom(name, colors, clothes))
    if (accessory !== undefined) put(RACKS.accessory, accessoryFrom(name, colors, accessory))
  }
  refit()
}
