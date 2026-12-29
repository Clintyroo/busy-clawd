import { atom, read, update } from 'claude-code'
import type { EngineInterface, RenderElement, RenderInput } from 'claude-code'

import { columnsFor, ROWS } from './cells'
import { chosenNow } from './choices'
import { classicNow, visitNow } from './classic'
import { wornNow } from './closet'
import type { Told } from './clawd'
import { waitFor } from './clock'
import { companyNow } from './company'
import { dialsNow } from './dialled'
import { sizeOf } from './dials'
import { editorNow } from './editor'
import { arrives } from './entrance'
import { nameOf, stageNow } from './falls'
import { fullscreenNow } from './fullscreen'
import { doingNow } from './head'
import { seeWhatHeDoes } from './lookups'
import { movementNow } from './movement'
import { ownFor } from './own'
import { LOWER, rowsFor } from './perch'
import { HEIGHT, HELPER_WIDTH, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './scenes'
import { filmFor } from './takes'
import { FROM_RIGHT, roomInClassic, roomInTerminal, styleHere, terminal } from './terminal'

/**
 * Where he stands: beside the message box or, in a terminal's classic layout and in VS Code, on rows of his own above it. Here is how much
 * room there is and what his drawing is given. `clawd.tsx` draws him.
 */

/** What he does and all that was picked for him, for any drawing of him. Whatever is as it comes is left out. */
async function toldNow($: EngineInterface): Promise<Told> {
  const doing = await doingNow($)
  const [worn, movement, most, chosen, dials] = await Promise.all([wornNow($), movementNow($), companyNow($), chosenNow($), dialsNow($)])

  return { ...doing, most, ...(await ownFor($, worn, chosen)), ...(movement === 'always' && { moves: true }), ...(Object.keys(chosen).length > 0 && { chosen }), ...(Object.keys(dials).length > 0 && { dials }) }
}

/** How many helpers fit in so much, if each of them takes so much. */
const fitIn = (free: number, each: number): number => Math.max(0, Math.min(MOST_HELPERS, Math.floor(free / each)))
/** Columns kept free at the message box's left end, where the app says `5 subagents working`. */
const WORDS = 30
/** How many helpers fit to his left without coming near those words, at the size that he and they are. */
const roomFor = (floatColumns: number, gutter: number, size: number): number => {
  const messageBox = floatColumns - 2 * gutter - 3
  const free = messageBox - WORDS - (WIDTH * size) / PER_COLUMN - 2

  return fitIn(free, (HELPER_WIDTH * size) / PER_COLUMN)
}

/** Beside the message box, or nothing if there is no place for him there. */
export async function besidePrompt($: EngineInterface, e: RenderInput<'BesidePrompt'>): Promise<RenderElement | undefined> {
  if (e.surface !== 'desktop' && e.surface !== 'terminal') return undefined

  const now = await stageNow($)
  if (now.isOff) return undefined
  const { Box, Client } = $.ui.resolve(e)
  const isTerminal = e.surface === 'terminal'
  if (isTerminal && (await fullscreenNow($)) === 'off') {
    // Nobody to see, but someone to notice if he is asked back in another session.
    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={FROM_RIGHT} bottom={0} width={1} height={1}>
          <Client key="lookout" module="./lookout.tsx" width={1} height={1} props={{}} />
        </Box>
      </Box>
    )
  }
  const { floatColumns, floatRows, maxColumns } = e.props
  const dials = await dialsNow($)
  const size = sizeOf(dials)
  const room = isTerminal ? roomInTerminal(floatColumns) : roomFor(floatColumns, maxColumns, size)
  const rows = isTerminal ? rowsFor(floatRows) : (HEIGHT * size) / PER_ROW
  if (room === undefined || rows === undefined) return undefined
  const told = await toldNow($)
  const way = await arrives($, told.chosen ?? {})
  await seeWhatHeDoes($)
  const columns = isTerminal ? columnsFor(room) : ((WIDTH + room * HELPER_WIDTH) * size) / PER_COLUMN

  // He stands on the message box's top edge, near its right end, at every window size.
  return (
    <Box width={0} height={0}>
      <Box position="absolute" anchor="above" right={FROM_RIGHT} bottom={isTerminal ? -LOWER : 0} width={columns} height={rows}>
        <Client key={nameOf(now)} module="./clawd.tsx" width={columns} height={rows} props={{ ...told, room, ...(way !== undefined && { arrives: way }), ...(isTerminal && { rows, style: await styleHere($), ...(terminal.isPlain && { isPlain: true }) }) }} />
      </Box>
    </Box>
  )
}

/** Whether what is on the screen is read out loud, where a drawing would only be in the way. */
export async function isReadOut($: EngineInterface): Promise<boolean> {
  const { isScreenReader } = await $.session.info().catch(() => ({ isScreenReader: false }))

  return isScreenReader === true
}
/** The band above the message box is the only place in a terminal's classic layout. Anywhere else he has a better one. */
export async function abovePrompt($: EngineInterface, e: RenderInput<'AbovePrompt', 'terminal'>): Promise<RenderElement | undefined> {
  terminal.isClassic = e.viewport?.isFullscreen === false
  if (!terminal.isClassic) return undefined

  const [now, here, picked] = await Promise.all([stageNow($), visitNow($), classicNow($)])
  const room = roomInClassic(e.props.bodyColumns, e.props.maxRows)
  if (now.isOff || here === 'gone' || picked === 'off' || e.props.hasSurvey || room === undefined || (await isReadOut($))) return undefined
  const { Box, Client } = $.ui.resolve(e)
  const told = await toldNow($)
  const columns = columnsFor(room)

  return (
    <Box width={e.props.bodyColumns} height={ROWS} justifyContent="flex-end">
      <Client key={nameOf(now)} module="./clawd.tsx" width={columns} height={ROWS} props={{ ...told, room, style: await styleHere($), ...(terminal.isPlain && { isPlain: true }), isUp: here === 'here' }} />
    </Box>
  )
}

// ---- In VS Code ----

/** Goes up when a take of him is over, so that he is drawn again and the next one comes on. */
const reel = atom({ plugin: 'busy-clawd', key: 'reel' } as const, 0)
/** How wide a column of the chat panel is, more or less, in its pixels. */
const EDITOR_COLUMN = 7
/** And how many of those each of his own is there, at the size he comes in. */
const EDITOR_SCALE = 1.5
/** VS Code's chat panel has only the band as well, and shows him there as a film: `takes.ts` makes it. */
export async function inEditor($: EngineInterface, e: RenderInput<'AbovePrompt', 'vscode'>): Promise<RenderElement | undefined> {
  const [now, picked] = await Promise.all([stageNow($), editorNow($)])
  if (now.isOff || picked === 'off' || e.props.hasSurvey) return undefined
  const { Box, Svg } = $.ui.resolve(e)
  const told = await toldNow($)
  const way = await arrives($, told.chosen ?? {})
  await seeWhatHeDoes($)
  await read($, reel)
  const size = sizeOf(told.dials ?? {}) * EDITOR_SCALE
  const room = fitIn(e.props.bodyColumns * EDITOR_COLUMN - WIDTH * size, HELPER_WIDTH * size)
  const { source, due } = filmFor({ ...told, room }, await $.clock.now(), way)
  waitFor($, 'films him again', due, () => void update($, reel, takes => takes + 1).catch(() => undefined))

  return (
    <Box justifyContent="flex-end">
      <Svg source={source} width={(WIDTH + room * HELPER_WIDTH) * size} height={HEIGHT * size} alt="Clawd" />
    </Box>
  )
}

/** The rows above the message box with his at the end, as he is to stand on it, or nothing if they are fine as they are. */
export const hisRowLast = <T extends { plugin: string }>(rows: readonly T[]): T[] | undefined => {
  const isHis = ({ plugin }: T): boolean => plugin === 'busy-clawd'
  if (!terminal.isClassic || !rows.slice(0, -1).some(isHis)) return undefined

  return [...rows.filter(row => !isHis(row)), ...rows.filter(isHis)]
}
