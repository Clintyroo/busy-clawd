import type { EngineInterface } from 'claude-code'

import { ACROSS, columnsFor, ROWS, styleFor } from './cells'
import type { Style } from './cells'
import { HELPER_WIDTH, MOST_HELPERS } from './pixels'

/** What he knows about the terminal he is in, if he is in one: whether it has the classic layout, what the setting says he should be made of, and what that comes to. */
export const terminal: { isHere: boolean; isClassic: boolean; picked?: unknown; style?: Style } = { isHere: false, isClassic: false }

/** What he is made of here, worked out when he is first drawn. */
export async function styleHere($: EngineInterface): Promise<Style> {
  if (terminal.style !== undefined) return terminal.style
  try {
    const [term, program, vte] = await Promise.all([$.env.get('TERM'), $.env.get('TERM_PROGRAM'), $.env.get('VTE_VERSION')])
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
export const roomInTerminal = (floatColumns: number, floatRows: number): number | undefined => {
  const free = floatColumns - FROM_RIGHT - columnsFor(0)

  return free < 0 || floatRows < ROWS ? undefined : Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / ACROSS)))
}

/**
 * How high a terminal with the classic layout has to be. What grows under him there pushes him up, and whatever leaves at the
 * top stays in the terminal for good. With a list of commands open there are 15 rows under his 6, and Claude Code leaves one free.
 */
const LEAST_ROWS = 24
/** The same in the classic layout, where he has rows of his own, and all the width that Claude Code gives them. */
export const roomInClassic = (columns: number, rows: number): number | undefined => {
  const free = columns - columnsFor(0)

  return free < 0 || rows < LEAST_ROWS ? undefined : Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / ACROSS)))
}

/** What `/clawd` says if there is no place for him, and if nothing can be opened at all, and what a right-click says if only that one doesn't open it. */
export const NO_PLACE = 'Clawd lives in the fullscreen layout: type /tui fullscreen. Or type /clawd on, and he comes by here while Claude works.'
/** What it says in the classic layout after `/clawd on` and `/clawd off`. */
export const COMES = `Clawd now stands above the message box while Claude works, if the window is ${LEAST_ROWS} lines high or more. Type /clawd off to stop that, or /clawd for his wardrobe.`
export const STAYS_AWAY = 'Clawd stays away from this layout. Type /clawd on to have him back, or /tui fullscreen for the layout he lives in.'
export const TYPE_IT = 'Type /clawd to open Clawd’s wardrobe'
export const NOWHERE = 'Clawd’s wardrobe can’t be opened here. He is in the desktop app, and in a terminal’s fullscreen layout.'
