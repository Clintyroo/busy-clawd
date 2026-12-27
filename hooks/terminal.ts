import type { EngineInterface } from 'claude-code'

import { ACROSS, columnsFor, styleFor } from './cells'
import type { Style } from './cells'
import { HELPER_WIDTH, MOST_HELPERS } from './pixels'

/** What he knows about the terminal he is in, if he is in one: what the setting says he should be made of, what that comes to, and whether it shows no colors. */
export const terminal: { isHere: boolean; picked?: unknown; style?: Style; isPlain: boolean } = { isHere: false, isPlain: false }
/** Whether Claude Code leaves out all colors: it goes by the same three. */
const hasNoColors = (term: string | undefined, no: string | undefined, force: string | undefined): boolean =>
  force ? /^(0|false)$/.test(force) : Boolean(no) || term === 'dumb'

/** What he is made of here, worked out when he is first drawn. */
export async function styleHere($: EngineInterface): Promise<Style> {
  if (terminal.style !== undefined) return terminal.style
  try {
    const [term, program, vte, no, force] = await Promise.all([$.env.get('TERM'), $.env.get('TERM_PROGRAM'), $.env.get('VTE_VERSION'), $.env.get('NO_COLOR'), $.env.get('FORCE_COLOR')])
    terminal.isPlain = hasNoColors(term, no, force)
    terminal.style = styleFor(terminal.picked, { term, program, vte })
  } catch {
    terminal.style = styleFor(terminal.picked)
  }

  return terminal.style
}

/** How far he stands from the right end of the message box, in columns. */
export const FROM_RIGHT = 3
/**
 * How many helpers fit to his left. A terminal keeps no words there, but lets nothing come further in from the right than 40
 * columns, however wide it is, and that is room for one. Without room for him it is `undefined`.
 */
export const roomInTerminal = (floatColumns: number): number | undefined => {
  const free = floatColumns - FROM_RIGHT - columnsFor(0)

  return free < 0 ? undefined : Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / ACROSS)))
}

/** What `/clawd` says if there is no place for him, or not even in the other layout as everything is read out, and if nothing can be opened at all, and what a right-click says if only that one doesn't open it. */
export const NO_PLACE = 'Clawd only fits in the fullscreen layout. Type /tui fullscreen to turn it on.'
export const READ_OUT = 'Clawd is only a drawing, so he isn’t there in screen reader mode.'
export const TYPE_IT = 'Type /clawd to open Clawd’s wardrobe'
export const NOWHERE = 'Clawd’s wardrobe can’t be opened here. He is in the desktop app, and in a terminal’s fullscreen layout.'
