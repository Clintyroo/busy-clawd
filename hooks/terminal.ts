import type { EngineInterface } from 'claude-code'

import { ACROSS, columnsFor, ROWS, styleFor } from './cells'
import type { Style } from './cells'
import { HELPER_WIDTH, MOST_HELPERS } from './pixels'
import { materialNow } from './style'

/** What he knows about the terminal he is in, if he is in one: what goes with it best. */
export const terminal: { isHere: boolean; style?: Style } = { isHere: false }

/** What he is made of here: what was picked, or else what goes with this terminal, which is only looked up once. */
export async function styleHere($: EngineInterface): Promise<Style> {
  const picked = await materialNow($)
  if (picked !== 'auto') return picked
  if (terminal.style !== undefined) return terminal.style
  try {
    const [term, program, vte] = await Promise.all([$.env.get('TERM'), $.env.get('TERM_PROGRAM'), $.env.get('VTE_VERSION')])
    terminal.style = styleFor(picked, { term, program, vte })
  } catch {
    terminal.style = styleFor(picked)
  }

  return terminal.style
}

/** How far he stands from the right end of the message box, in columns. */
export const FROM_RIGHT = 3
/**
 * How many helpers fit to his left. A terminal keeps no words there, but lets nothing come further in from the right than 40
 * columns, however wide it is, and that is room for one. Without room for him it is `undefined`.
 */
export const roomInTerminal = (floatColumns: number, floatRows: number): number | undefined => {
  const free = floatColumns - FROM_RIGHT - columnsFor(0)

  return free < 0 || floatRows < ROWS ? undefined : Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / ACROSS)))
}

/** What `/clawd` says if there is no place for him, and if nothing can be opened at all, and what a right-click says if only that one doesn't open it. */
export const NO_PLACE = 'Clawd only fits in the fullscreen layout. Type /tui fullscreen to turn it on.'
export const TYPE_IT = 'Type /clawd to open Clawd’s wardrobe'
export const NOWHERE = 'Clawd’s wardrobe can’t be opened here. He is in the desktop app, and in a terminal’s fullscreen layout.'
