import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Act, Doing, OwnWork, ScreenAct } from '../types'
import { actForTool } from './acts'
import { PAUSE_FOR } from './motion'
import { COMPUTERS, HEIGHT, HELPER_WIDTH, isScreenAct, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './scenes'

const START: Doing = { act: 'idle', task: null, computer: 0, helpers: [], born: 0 }
const crew = atom({ plugin: 'busy-clawd', key: 'crew' } as const, START)

/** Columns kept free at the message box's left end, where the app says `5 subagents working`. */
const WORDS = 30
/** How many helpers fit to his left without coming near those words. */
const roomFor = (floatColumns: number, gutter: number): number => {
  const messageBox = floatColumns - 2 * gutter - 3
  const free = messageBox - WORDS - WIDTH / PER_COLUMN - 2

  return Math.max(0, Math.min(MOST_HELPERS, Math.floor(free / (HELPER_WIDTH / PER_COLUMN))))
}

/** What the main conversation is doing; `team` only while it waits on its agents with nothing of its own to do. */
let main: Act = 'idle'
let isInTurn = false
/** Whether he has sat down to work yet in this response. Until then he thinks on his feet. */
let isAtDesk = false
/** Whether the next response only carries on after an agent reported back, rather than answering a new message. */
let isCarryingOn = false
/** When the last response ended, and whether it was cut short. */
let endedAt = Number.NEGATIVE_INFINITY
let wasCutShort = false
/** A new response this soon after the last one was already waiting to cut in, in milliseconds: nobody types that fast. */
const CUTS_IN = 2500
/** Whether a new message interrupts what he was doing, or follows an interruption he is still sitting at his desk after. */
const isInterrupting = (now: number): boolean => now - endedAt < (wasCutShort ? PAUSE_FOR * 100 : CUTS_IN)
const thinking = (): Act => (isAtDesk ? 'think' : 'ponder')
/** The last work he did himself, kept from one response to the next. Watching his agents isn't any. */
let task: OwnWork | null = START.task
let computer = START.computer
let born = START.born
/** The main conversation's tools that are still running, oldest first, and what it is writing or thinking meanwhile. */
const running = new Map<string, Act>()
let streaming: Act | undefined
/** What is left for him when something ends: a tool of his own first, then what he is writing, and only then his agents. */
const whatIsLeft = (): Act => {
  const tools = [...running.values()]

  return tools.findLast(act => act !== 'team') ?? streaming ?? tools.at(-1) ?? thinking()
}
/** The agents now working, and the number each was given, which it keeps if it is woken again. */
const working = new Set<string>()
const numbers = new Map<string, number>()

/** Before any agent has started, he is still writing out what they should do. */
const actNow = (): Act => (main === 'team' && working.size === 0 ? 'reply' : main)
const now = (): Doing => ({
  act: actNow(),
  task,
  computer,
  helpers: [...working].map(id => numbers.get(id) ?? 0),
  born,
})
/** Tells him what is going on. It is never waited on, so it can't hold up a reply, a tool or an agent. */
let told = ''
function tell($: EngineInterface): void {
  const act = actNow()
  if (isScreenAct(act)) {
    if (act !== 'team') task = act
    isAtDesk = true
  }
  const news = JSON.stringify(now())
  if (news === told) return
  told = news
  // Read as it is written, so whichever write lands last holds the latest.
  void update($, crew, () => now()).catch(() => {
    told = ''
  })
}
function show($: EngineInterface, act: Act | undefined): void {
  if (act === undefined) return
  main = act
  tell($)
}

const join = (id: string): void => {
  if (!numbers.has(id)) numbers.set(id, born++)
  working.add(id)
  // With anyone working for him he is at his desk, whatever he was doing when they started.
  isAtDesk = true
  if (!isInTurn || (running.size > 0 && whatIsLeft() === 'team')) main = 'team'
  else if (main === 'ponder') main = 'think'
}
const leave = (id: string): void => {
  if (!working.delete(id) || working.size > 0 || main !== 'team') return
  main = isInTurn ? thinking() : 'idle'
}
/** Checks the count against the session's own list, for an agent that ended without a word or was already running. */
async function recount($: EngineInterface): Promise<void> {
  for (const { id, status } of await $.agent.list()) {
    if (status === 'running') join(id)
    else if (status !== 'pending') leave(id)
  }
  tell($)
}

// No theme is set, so every color, panel and font stays the app's own.
export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    // After a reload he picks up where he was, but counts his helpers afresh.
    const last = await read($, crew)
    computer = last.computer
    // What an older version left there may still be the bars, which are no work of his.
    task ??= (last.task as ScreenAct | null) === 'team' ? null : last.task
    born = Math.max(born, last.born)
    await recount($).catch(() => undefined)

    return next(e)
  })

  // Comes just before the response it starts. Only who sent it matters here, not what it says.
  on('prompt.submit', ($, e, next) => {
    if (e.turnId === undefined) isCarryingOn = e.origin.kind === 'task-notification'

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      running.clear()
      streaming = undefined
      isInTurn = true
      // One computer for the whole response, and never the one he had last. But he stays at his desk while anyone is
      // working for him, new message or not, when an agent reports back, and when he is interrupted there: it is still the
      // same job.
      if (working.size > 0) isAtDesk = true
      else if (!isCarryingOn && !(isAtDesk && isInterrupting(await $.clock.now()))) {
        isAtDesk = false
        computer = (computer + 1 + Math.floor(Math.random() * (COMPUTERS - 1))) % COMPUTERS
      }
      isCarryingOn = false
      show($, thinking())
      void recount($).catch(() => undefined)
    } else {
      join(e.agentId)
      tell($)
    }

    return next(e)
  })

  // Watches the kind of each piece as it streams, never its words, and passes every piece on unchanged.
  on('turn.step', async function* ($, e, next) {
    const isHis = e.agentId === undefined
    // Known already, unless he was reloaded partway through a response.
    if (isHis) isInTurn = true
    try {
      for await (const piece of next(e)) {
        if (isHis) {
          const act = piece.kind === 'thinking' ? thinking() : piece.kind === 'text' ? 'reply' : piece.kind === 'tool' ? actForTool(piece.name) : undefined
          if (act !== undefined) {
            // Calling an agent starts with writing out what it should do, whoever else is at work already.
            streaming = act === 'team' ? 'reply' : act
            show($, streaming)
          }
        }
        yield piece
      }
    } finally {
      if (isHis) {
        streaming = undefined
        // A tool can start before he has finished writing, and then it is all that is left.
        if (running.size > 0) show($, whatIsLeft())
      }
    }
  })

  on('tool.call', async ($, e, next) => {
    const doing = e.agentId === undefined ? actForTool(e.tool) : undefined

    if (doing === undefined) return next(e)
    running.set(e.tool_use_id, doing)
    // Waiting on an agent never comes before something he is doing himself.
    show($, doing === 'team' ? whatIsLeft() : doing)

    try {
      return await next(e)
    } finally {
      // One that only ends after its response was stopped changes nothing any more.
      if (running.delete(e.tool_use_id)) show($, whatIsLeft())
    }
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      running.clear()
      streaming = undefined
      isInTurn = false
      endedAt = await $.clock.now()
      wasCutShort = e.reason !== 'answer'
      // With agents still at work he stays to keep an eye on them.
      show($, working.size > 0 ? 'team' : !wasCutShort ? 'done' : isAtDesk ? 'pause' : 'idle')
      void recount($).catch(() => undefined)
    } else {
      leave(e.agentId)
      tell($)
    }

    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    // The terminal draws whole cells only, too coarse for him.
    if (e.surface !== 'desktop') {
      return next(e)
    }

    const { Box, Client } = $.ui.resolve(e)
    const room = roomFor(e.props.floatColumns, e.props.maxColumns)
    const columns = (WIDTH + room * HELPER_WIDTH) / PER_COLUMN
    const rows = HEIGHT / PER_ROW

    // He stands on the message box's top edge, near its right end, at every window size.
    return (
      <Box width={0} height={0}>
        <Box position="absolute" anchor="above" right={3} bottom={0} width={columns} height={rows}>
          <Client key="clawd" module="./clawd.tsx" width={columns} height={rows} props={{ ...(await read($, crew)), room }} />
        </Box>
      </Box>
    )
  })
}
