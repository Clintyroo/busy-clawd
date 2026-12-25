import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { MockClock } from 'claude-code/testing'

import type { Act, Doing } from '../types'
import { actForTool } from './acts'
import { IDLES } from './idles'
import { begin, dropOf, hear, isMoving, move, PAUSE_FOR, tick, timeOf } from './motion'
import type { Live } from './motion'
import { COMPUTERS, frame, HEIGHT, HELPER_WIDTH, MOST_HELPERS, WIDTH } from './scenes'
import type { Helper, Part, Scene } from './scenes'

const beside = (floatColumns: number) =>
  ({
    plugin: 'quiet-clawd',
    component: 'BesidePrompt',
    requestId: 'site:beside-prompt',
    props: { maxColumns: 12, floatRows: 14, floatColumns, isWorking: false, view: {} },
    surface: 'desktop',
  }) as const
const WORK = ['command', 'reply', 'code', 'read', 'web', 'team'] as const
const SCENES: Scene[] = ['idle', 'ponder', 'think', 'pause', 'done', 'sleep', ...WORK]

const isInside = (parts: readonly Part[], width: number): boolean =>
  parts.every(([x, y, w, h]) => x >= 0 && y >= 0 && x + w <= width && y + h <= HEIGHT)

test('every frame of every scene stays inside his space and small enough to draw', () => {
  for (const scene of SCENES) {
    for (let computer = 0; computer < COMPUTERS; computer++) {
      for (let t = 0; t < 600; t++) {
        const parts = frame(scene, t, computer)
        expect(parts.length > 0 && parts.length < 120).toBe(true)
        expect(isInside(parts, WIDTH)).toBe(true)
      }
    }
  }
})

test('any number of helpers stays inside its space, on every screen', () => {
  for (let count = 1; count <= 24; count++) {
    for (let t = 0; t < 60; t += 1) {
      const helpers: Helper[] = Array.from({ length: count }, (_, i) => ({ id: i, age: t, place: i, ...(i === 1 && t < 14 && { leaving: t }) }))
      for (const room of [0, MOST_HELPERS]) {
        const parts = frame('team', t, t % COMPUTERS, undefined, { helpers, room })
        const width = WIDTH + room * HELPER_WIDTH
        expect([count, room, t, isInside(parts, width)]).toEqual([count, room, t, true])
        expect(JSON.stringify(parts).length < 40000).toBe(true)
      }
    }
  }
})

test('five stand beside him at most, and every agent has its own bar on his screen', () => {
  const EMPTY = '#3a4742'
  for (let computer = 0; computer < COMPUTERS; computer++) {
    for (let count = 1; count <= 12; count++) {
      const helpers: Helper[] = Array.from({ length: count }, (_, i) => ({ id: i, age: 60, place: i }))
      const parts = frame('team', 60, computer, undefined, { helpers, room: MOST_HELPERS })
      // A helper's little laptop is 16 by 13, and nothing else is.
      expect(parts.filter(([, , w, h]) => w === 16 && h === 13).length).toBe(Math.min(5, count))
      expect(parts.filter(([, , , , color]) => color === EMPTY).length).toBe(count)
    }
  }
})

/** Plays a while of him, frame by frame, and hands each one over. */
const play = (live: Live, frames: number, see: (live: Live, parts: Part[]) => void): void => {
  for (let i = 1; i <= frames; i++) {
    if (i % 3 === 0) tick(live)
    move(live, MOST_HELPERS, false)
    see(live, frame(live.scene, timeOf(live), live.computer, live.shown, { helpers: live.helpers, room: MOST_HELPERS }, dropOf(live)))
  }
}
const at = (act: Act, helpers: number[] = [], computer = 1): Doing => ({ act, task: 'reply', computer, helpers, born: 9 })

test('helpers pop up, walk along and duck away in many small steps, always inside their space', () => {
  const live = begin(at('team'))
  const width = WIDTH + MOST_HELPERS * HELPER_WIDTH
  const tops = new Set<number>()
  const places = new Set<number>()
  let furthest = 0
  let last: number | undefined
  const see = ({ helpers }: Live, parts: Part[]): void => {
    expect(isInside(parts, width)).toBe(true)
    helpers.filter(({ id }) => id === 0).forEach(({ drop = 0 }) => tops.add(Math.round(drop * 2)))
    const second = helpers.find(({ id }) => id === 1)
    if (second !== undefined) {
      places.add(second.place)
      if (last !== undefined) furthest = Math.max(furthest, Math.abs(second.place - last))
      last = second.place
    }
  }
  hear(live, at('team', [0, 1, 2, 3, 4, 5, 6]))
  play(live, 90, see)
  expect(live.helpers.filter(({ isHidden }) => isHidden === false).map(({ id }) => id)).toEqual([0, 1, 2, 3, 4])
  hear(live, at('team', [1, 2, 3, 4, 5, 6]))
  play(live, 120, see)
  // Everyone has moved up one, and the sixth has stepped in.
  expect(live.helpers.map(({ id, place, isHidden }) => [id, place, isHidden])).toEqual([[1, 0, false], [2, 1, false], [3, 2, false], [4, 3, false], [5, 4, false], [6, 5, true]])
  expect(isMoving(live)).toBe(false)
  expect(tops.size >= 14).toBe(true)
  expect(places.size >= 20).toBe(true)
  // Never more than a few of his pixels in one frame.
  expect(furthest * HELPER_WIDTH < 4).toBe(true)
  hear(live, at('team', []))
  play(live, 120, see)
  expect(live.helpers).toEqual([])
})

test('every idle stays close to him, starts and ends just standing there, and keeps low', () => {
  const standing = JSON.stringify(frame('idle', 0, 0))
  expect(IDLES.length >= 20).toBe(true)
  expect(new Set(IDLES.map(({ name }) => name)).size).toBe(IDLES.length)
  IDLES.forEach(({ name, lasts }, which) => {
    const looks = new Set<string>()
    for (let i = 0; i <= lasts * 3; i++) {
      const parts = frame('idle', 0, 0, undefined, undefined, 0, { which, t: i / 3 })
      looks.add(JSON.stringify(parts))
      expect([name, i, isInside(parts, WIDTH), parts.length < 60]).toEqual([name, i, true, true])
    }
    // Short, and with something to see.
    expect([name, lasts <= 110, looks.size >= 4]).toEqual([name, true, true])
    const body = (t: number): string => JSON.stringify(frame('idle', 0, 0, undefined, undefined, 0, { which, t }).filter(([, , w]) => w === 24))
    expect([name, body(0)]).toEqual([name, JSON.stringify((JSON.parse(standing) as Part[]).filter(([, , w]) => w === 24))])
    expect([name, body(lasts)]).toEqual([name, body(0)])
  })
})

test('he passes the time now and then, never the same way twice running, and drops it at once for work', () => {
  const live = begin(at('idle'))
  const seen: number[] = []
  let busy = 0
  for (let i = 0; i < 2900 * 3; i++) {
    const before = live.idle
    if (i % 3 === 0) tick(live)
    move(live, 0, false)
    if (live.idle !== undefined) busy += 1
    if (live.idle !== undefined && before === undefined) seen.push(live.idle.which)
  }
  expect(seen.length >= 4 && new Set(seen).size === seen.length).toBe(true)
  // Mostly he just stands there.
  expect(busy / (2900 * 3) < 0.35).toBe(true)
  live.idle = { which: 0, t: 1 }
  hear(live, at('think'))
  play(live, 30, () => undefined)
  expect([live.scene, live.idle]).toEqual(['think', undefined])
  // Nothing starts while nobody is looking.
  const alone = begin(at('idle'))
  for (let i = 0; i < 2000; i++) tick(alone, false)
  expect(alone.idle).toBe(undefined)
})

test('everyone blinks every three to seven seconds, unevenly, each in their own time, with the odd double', () => {
  const live = begin(at('team', [0, 1]))
  const shut: number[][] = [[], [], []]
  const ticks = 18000
  for (let i = 0; i < ticks; i++) {
    tick(live)
    ;[live.lids.shut > 0, ...live.helpers.map(({ isBlinking }) => isBlinking === true)].forEach((isShut, who) => {
      if (isShut) shut[who]?.push(i)
    })
  }
  shut.forEach(times => {
    // Two tenths of a second each: the first tenth of every blink, and the time from the end of one to the next.
    const starts = times.filter((t, i) => t !== (times[i - 1] ?? -9) + 1)
    const gaps = starts.slice(1).map((t, i) => t - (starts[i] ?? 0) - 2)
    const doubles = gaps.filter(g => g < 10).length
    // The very last one may be cut off halfway by the end of the half hour.
    expect(times.length).toBe(starts.length * 2 - (starts.at(-1) === ticks - 1 ? 1 : 0))
    expect(gaps.every(g => g <= 3 || (g >= 29 && g <= 71))).toBe(true)
    // Half an hour of blinks: about one in five is a double, and never three in a row.
    expect([doubles / gaps.length > 0.08, doubles / gaps.length < 0.28]).toEqual([true, true])
    expect(gaps.some((g, i) => g < 10 && (gaps[i + 1] ?? 99) < 10)).toBe(false)
    expect(new Set(gaps).size > 20).toBe(true)
  })
  expect(shut[0]).not.toEqual(shut[1])
  expect(shut[1]).not.toEqual(shut[2])
  // A blink is something you can see, at a computer and standing about.
  for (const scene of ['idle', 'think', 'reply'] as const) {
    const seen = (isBlinking: boolean): string => JSON.stringify(frame(scene, 5, 2, undefined, undefined, 0, undefined, isBlinking))
    expect(seen(true) === seen(false)).toBe(false)
  }
})

test('his first idle comes four seconds after a response, and each next one forty seconds after the last', () => {
  // Celebrating first, or cut short with nothing to celebrate.
  for (const ending of ['done', 'idle'] as const) {
    const live = begin(at('reply'))
    play(live, 60, () => undefined)
    hear(live, at(ending))
    const starts: number[] = []
    const ends: number[] = []
    let wasIdling = false
    for (let i = 1; i <= 1500 * 3; i++) {
      if (i % 3 === 0) tick(live)
      move(live, 0, false)
      const isIdling = live.idle !== undefined
      if (isIdling && !wasIdling) starts.push(i / 3)
      if (!isIdling && wasIdling) ends.push(i / 3)
      wasIdling = isIdling
    }
    expect([ending, (starts[0] ?? 0) >= 36 && (starts[0] ?? 0) <= 50]).toEqual([ending, true])
    const gaps = starts.slice(1).map((t, i) => t - (ends[i] ?? 0))
    expect(gaps.length >= 2 && gaps.every(gap => Math.abs(gap - 400) <= 2)).toBe(true)
  }
})

test('his happy jump is a small hop and a smaller one, in many small steps, with quick sparks', () => {
  const live = begin(at('reply'))
  const tops: number[] = []
  play(live, 60, () => undefined)
  hear(live, at('done'))
  play(live, 90, (now, parts) => {
    expect(isInside(parts, WIDTH + MOST_HELPERS * HELPER_WIDTH)).toBe(true)
    // The top of his body: the widest thing there is while he stands on his own.
    if (now.scene === 'done' && dropOf(now) === 0) tops.push(Math.min(...parts.filter(([, , w]) => w === 24).map(([, y]) => y)))
  })
  expect(new Set(tops).size >= 12).toBe(true)
  // Never higher than half his own height, and all over in a second and a half.
  expect(Math.min(...tops) >= 20).toBe(true)
  expect(tops.slice(45).every(y => y === tops.at(-1))).toBe(true)
  const sparksAt = (t: number): number => frame('done', t, 0).length - frame('done', 15, 0).length
  expect(Array.from({ length: 28 }, (_, t) => sparksAt(t) === 5).filter(Boolean).length).toBe(8)
  const steps = tops.slice(1).map((y, i) => Math.abs(y - (tops[i] ?? y)))
  expect(Math.max(...steps) <= 3).toBe(true)
  // He hangs for a moment at the top, so level stretches count once.
  const path = tops.filter((y, i) => y !== tops[i - 1])
  const peaks = path.filter((y, i) => y < 27.5 && y < (path[i - 1] ?? 99) && y < (path[i + 1] ?? 99))
  expect(peaks.length).toBe(2)
  expect((peaks[0] ?? 0) < (peaks[1] ?? 0)).toBe(true)
})

test('he ducks down and pops up when he changes seat, and stays put when he does not', () => {
  const live = begin(at('idle'))
  const drops: number[] = []
  const see = (now: Live, parts: Part[]): void => {
    expect(isInside(parts, WIDTH + MOST_HELPERS * HELPER_WIDTH)).toBe(true)
    if (dropOf(now) !== 0) drops.push(dropOf(now))
  }
  hear(live, at('think', [], 3))
  play(live, 60, see)
  expect([live.scene, live.computer]).toEqual(['think', 3])
  expect(drops.length >= 18).toBe(true)
  drops.length = 0
  for (const act of ['command', 'think', 'reply'] as const) {
    hear(live, at(act, [], 3))
    play(live, 90, see)
    expect(live.scene).toBe(act)
  }
  expect(drops).toEqual([])
  // With motion turned down there is no ducking at all.
  hear(live, at('think', [], 4))
  tick(live)
  move(live, MOST_HELPERS, true)
  expect([live.scene, live.computer, dropOf(live)]).toEqual(['think', 4, 0])
})

test('a helper gets three tiny yellow sparks as it finishes, and nobody else does', () => {
  // Above every hat, where nothing else of a helper's is.
  const sparksAt = (leaving: number | undefined): Part[] => {
    const helpers: Helper[] = [{ id: 1, age: 60, place: 0, ...(leaving !== undefined && { leaving }) }, { id: 2, age: 60, place: 1 }]
    return frame('reply', 60, 0, undefined, { helpers, room: 2 }).filter(([x, y, w, h, color]) => x < 2 * HELPER_WIDTH && y < 31.5 && w <= 1 && h <= 1 && color === '#f2bd4b')
  }
  expect(sparksAt(undefined)).toEqual([])
  const lit = Array.from({ length: 51 }, (_, i) => sparksAt(i / 3).length)
  expect(lit.every(n => n === 0 || n === 3)).toBe(true)
  // There for well under a second, and only beside the one that finished.
  expect(lit.filter(n => n === 3).length >= 15 && lit.filter(n => n === 3).length <= 24).toBe(true)
  expect(sparksAt(5).every(([x]) => x >= HELPER_WIDTH)).toBe(true)
})

test('while he thinks his bubble always holds one to three dots, over whatever was on his screen', () => {
  const PALE = '#c9d6ce'
  for (let computer = 0; computer < COMPUTERS; computer++) {
    for (const act of [undefined, ...WORK]) {
      for (let t = 0; t < 70; t++) {
        const parts = frame('think', t, computer, act && { act, t: 40 })
        const bubble = parts.findLastIndex(([, , w, h, color]) => w === 20 && h === 10 && color === PALE)
        const dots = parts.slice(bubble + 3)
        expect(bubble > 0 && dots.length >= 1 && dots.length <= 3 && dots.every(([, , w, h]) => w === 3 && h === 3)).toBe(true)
      }
    }
  }
})

test('each kind of work leaves its own screen to think over, and it settles', () => {
  for (let computer = 0; computer < COMPUTERS; computer++) {
    const looks = WORK.map(act => {
      const helpers: Helper[] = [{ id: 0, age: 50, place: 0 }]
      const at = (t: number): string => JSON.stringify(frame('think', t, computer, { act, t: 100 }, { helpers, room: 2 }))
      // Only his blink, his dots and a waiting cursor move.
      expect(at(4)).toBe(at(324))
      return at(4)
    })
    expect(new Set(looks).size).toBe(WORK.length)
  }
})

test('each tool gets the right screen', () => {
  const wanted: [string, Act | undefined][] = [
    ['Bash', 'command'], ['PowerShell', 'command'], ['mcp__terminal__run_in_terminal', 'command'],
    ['Edit', 'code'], ['Write', 'code'], ['Read', 'read'], ['Grep', 'read'], ['mcp__x__search_threads', 'read'],
    ['WebSearch', 'web'], ['WebFetch', 'web'], ['mcp__Claude_Browser__navigate', 'web'], ['mcp__chrome-devtools__click', 'web'],
    ['Agent', 'team'], ['mcp__ccd_turn__update_plan', undefined],
  ]
  for (const [tool, act] of wanted) expect([tool, actForTool(tool)]).toEqual([tool, act])
})

/** Stands in for the engine's own memory, and keeps every change he is told of. */
const memory = (on: On): Doing[] => {
  const seen: Doing[] = []
  on('state.get', () => ({ value: { value: seen.at(-1), version: seen.length } }))
  on('state.set', (_, e) => {
    seen.push(e.value as Doing)
    return { value: { isSet: true, version: seen.length } }
  })

  return seen
}
/** Stands in for the rest of the engine: turns, replies, tools and the list of agents. */
const engine = (on: On): MockClock => {
  const clock = mock.clock(on, { now: 1_000_000 })
  on('agent.list', () => ({ value: [] }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('tool.call', async () => {
    // A real tool takes a moment.
    for (let i = 0; i < 200; i++) await Promise.resolve()
    return { result: {} }
  })
  on('turn.step', async function* (_, e) {
    yield { kind: 'thinking', index: 0, text: 'hm' } as const
    yield { kind: 'text', index: 1, text: 'Hello' } as const
    yield { kind: 'tool', index: 2, id: 'a', name: 'Edit' } as const
    return { turnId: e.turnId, index: e.index, answer: 'Hello', toolUses: [], stopReason: 'end_turn', usage: null } as const
  })

  return clock
}
/** As long as it takes someone to read a reply and type the next message. */
const A_WHILE = 60_000
const ended = { reason: 'answer', answer: 'Hello', durationMs: 1, isAborted: false } as const

test('he follows a turn at one computer, passes the reply on untouched, and changes computer for the next', async ($, on) => {
  const seen = memory(on)
  const clock = engine(on)
  await $.turn.start({ text: 'hi', turnId: 't1' })
  const pieces: string[] = []
  for await (const piece of $.turn.step({ turnId: 't1', index: 0, model: 'm', messageCount: 1 })) pieces.push(piece.kind)
  expect(pieces).toEqual(['thinking', 'text', 'tool'])
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  // A helper's own work isn't his to act out.
  for await (const piece of $.turn.step({ turnId: 'h', index: 0, model: 'm', messageCount: 1, agentId: 'h' })) void piece
  await $.turn.complete({ turnId: 't1', ...ended })

  expect(seen.map(({ act }) => act).filter((act, i, all) => act !== all[i - 1])).toEqual(['ponder', 'reply', 'code', 'command', 'think', 'done'])
  expect(new Set(seen.map(({ computer }) => computer)).size).toBe(1)
  const first = seen[0]?.computer
  await clock.advance(A_WHILE)
  await $.turn.start({ text: 'again', turnId: 't2' })
  expect(seen.at(-1)?.act).toBe('ponder')
  expect(seen.at(-1)?.computer === first).toBe(false)
  // What he thinks over at his desk is the last thing he did.
  expect(seen.map(({ act, task }) => act === 'think' && task).filter(Boolean)).toEqual(['command'])
})

test('there is one helper for each agent at work, and he watches them until the last is done', async ($, on) => {
  const seen = memory(on)
  engine(on)
  const last = (): [Act | undefined, readonly number[] | undefined] => [seen.at(-1)?.act, seen.at(-1)?.helpers]
  await $.turn.start({ text: 'hi', turnId: 't1' })
  for (const id of ['a', 'b', 'c']) await $.turn.start({ text: '', turnId: id, agentId: id })
  expect(last()).toEqual(['think', [0, 1, 2]])
  await $.turn.complete({ turnId: 'b', agentId: 'b', ...ended })
  expect(last()).toEqual(['think', [0, 2]])
  await $.turn.complete({ turnId: 't1', ...ended })
  expect(last()).toEqual(['team', [0, 2]])
  expect(seen.at(-1)?.task).toBe('team')
  // Woken again, it is the same helper as before.
  await $.turn.start({ text: '', turnId: 'b2', agentId: 'b' })
  expect(last()).toEqual(['team', [0, 2, 1]])
  for (const id of ['a', 'b', 'c']) await $.turn.complete({ turnId: id, agentId: id, ...ended })
  expect(last()).toEqual(['idle', []])
})

test('he thinks on his feet after a message, but stays at his desk when an agent reports back', async ($, on) => {
  const seen = memory(on)
  const clock = engine(on)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  const last = (): [Act | undefined, number | undefined] => [seen.at(-1)?.act, seen.at(-1)?.computer]
  const respond = async (kind: 'composer' | 'bridge' | 'sdk' | 'task-notification', turnId: string): Promise<void> => {
    await $.prompt.submit({ text: 'hi', origin: { kind } } as Parameters<typeof $.prompt.submit>[0])
    await $.turn.start({ text: 'hi', turnId })
  }
  await respond('sdk', 't1')
  const desk = last()[1]
  expect(last()).toEqual(['ponder', desk])
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  // He is told without anyone waiting on it, so it lands a moment later.
  for (let i = 0; i < 200; i++) await Promise.resolve()
  expect(last()).toEqual(['think', desk])
  await $.turn.complete({ turnId: 't1', ...ended })
  // The same job goes on at the same computer.
  await respond('task-notification', 't2')
  expect(last()).toEqual(['think', desk])
  await $.turn.complete({ turnId: 't2', ...ended })
  // A new message, from this app or a phone, starts afresh.
  for (const kind of ['composer', 'bridge', 'sdk'] as const) {
    const before = last()[1]
    await clock.advance(A_WHILE)
    await respond(kind, kind)
    expect(last()[0]).toBe('ponder')
    expect(last()[1] === before).toBe(false)
    await $.turn.complete({ turnId: kind, ...ended })
  }
})

test('he never leaves his desk or changes it while anyone is working for him', async ($, on) => {
  const seen = memory(on)
  const clock = engine(on)
  on('prompt.submit', (_, e) => ({ text: e.text }))
  const last = (): [Act | undefined, number | undefined] => [seen.at(-1)?.act, seen.at(-1)?.computer]
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 200; i++) await Promise.resolve()
  }
  const say = async (turnId: string): Promise<void> => {
    await $.prompt.submit({ text: 'hi', origin: { kind: 'sdk' } } as Parameters<typeof $.prompt.submit>[0])
    await $.turn.start({ text: 'hi', turnId })
    await settle()
  }
  await say('t1')
  const desk = last()[1]
  for (const id of ['a', 'b']) await $.turn.start({ text: '', turnId: id, agentId: id })
  await $.turn.complete({ turnId: 't1', ...ended })
  await settle()
  expect(last()).toEqual(['team', desk])
  const from = seen.length
  // New messages while they work, one of them stopped partway.
  await say('t2')
  expect(last()).toEqual(['think', desk])
  await $.turn.complete({ turnId: 't2', ...ended })
  await say('t3')
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  await $.turn.complete({ turnId: 't3', ...ended, reason: 'aborted', isAborted: true })
  await settle()
  await $.turn.complete({ turnId: 'a', agentId: 'a', ...ended })
  await say('t4')
  await $.turn.complete({ turnId: 't4', ...ended })
  await settle()
  const while_ = seen.slice(from)
  expect(while_.every(({ helpers }) => helpers.length > 0)).toBe(true)
  expect(while_.filter(({ act }) => ['ponder', 'idle', 'done'].includes(act))).toEqual([])
  expect(new Set(while_.map(({ computer }) => computer))).toEqual(new Set([desk]))
  // Once the last is done he is free to get up, and the next message is a fresh start.
  await $.turn.complete({ turnId: 'b', agentId: 'b', ...ended })
  await settle()
  expect(last()[0]).toBe('idle')
  await clock.advance(A_WHILE)
  await say('t5')
  expect(last()[0]).toBe('ponder')
  expect(last()[1] === desk).toBe(false)
})

test('interrupted at his desk he stays there, and picks up again at the same computer', async ($, on) => {
  const seen = memory(on)
  const clock = engine(on)
  const last = (): [Act | undefined, number | undefined] => [seen.at(-1)?.act, seen.at(-1)?.computer]
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 200; i++) await Promise.resolve()
  }
  const work = async (turnId: string): Promise<void> => {
    await $.turn.start({ text: 'hi', turnId })
    await $.tool.call({ tool: 'WebSearch', query: 'cats', mode: 'standard' })
    await settle()
  }
  const stop = async (turnId: string): Promise<void> => {
    await $.turn.complete({ turnId, ...ended, reason: 'aborted', isAborted: true })
    await settle()
  }
  const say = async (turnId: string): Promise<void> => {
    await $.turn.start({ text: 'no, this', turnId })
    await settle()
  }
  await work('t1')
  const desk = last()[1]

  // Stopped, then told something else a little later.
  await stop('t1')
  expect(last()).toEqual(['pause', desk])
  await clock.advance(20_000)
  await say('t2')
  expect(last()).toEqual(['think', desk])

  // A message that cuts in: one response ends and the next begins at once, however the first one is said to have ended.
  await $.tool.call({ tool: 'WebSearch', query: 'dogs', mode: 'standard' })
  await $.turn.complete({ turnId: 't2', ...ended })
  await say('t3')
  expect(last()).toEqual(['think', desk])
  await stop('t3')
  await say('t4')
  expect(last()).toEqual(['think', desk])

  // Left alone long enough he has got up, so the next message is a fresh start.
  await stop('t4')
  await clock.advance(40_000)
  await say('t5')
  expect(last()[0]).toBe('ponder')
  expect(last()[1] === desk).toBe(false)

  // Stopped before he ever sat down, there is no desk to stay at.
  await stop('t5')
  expect(last()[0]).toBe('idle')
  await say('t6')
  expect(last()[0]).toBe('ponder')
})

test('with a follow-up waiting he neither gets up nor celebrates, and without one he does', () => {
  // However soon after the end the next message starts, up to nearly a second.
  for (const wait of [1, 6, 15, 26]) {
    const live = begin(at('reply', [], 2))
    play(live, 120, () => undefined)
    let ducks = 0
    const scenes = new Set<Scene>()
    const see = (now: Live): void => {
      if (dropOf(now) !== 0) ducks += 1
      scenes.add(now.scene)
    }
    hear(live, at('done', [], 2))
    play(live, wait, see)
    hear(live, at('think', [], 2))
    play(live, 90, see)
    expect([wait, live.scene, live.computer, ducks, scenes.has('done')]).toEqual([wait, 'think', 2, 0, false])
  }
  const live = begin(at('reply', [], 2))
  play(live, 120, () => undefined)
  hear(live, at('done', [], 2))
  play(live, 75, () => undefined)
  expect(live.scene).toBe('done')
})

test('paused he sits still with no bubble, and gets up after half a minute', () => {
  const PALE = '#c9d6ce'
  for (let computer = 0; computer < COMPUTERS; computer++) {
    const paused = (t: number): Part[] => frame('pause', t, computer, { act: 'web', t: 60 })
    expect(paused(10).some(([, , w, h, color]) => w === 20 && h === 10 && color === PALE)).toBe(false)
    expect(JSON.stringify(paused(4))).toBe(JSON.stringify(paused(104)))
  }
  const live = begin(at('web', [], 3))
  play(live, 60, () => undefined)
  let ducks = 0
  hear(live, at('pause', [], 3))
  play(live, (PAUSE_FOR - 5) * 3, now => {
    if (dropOf(now) !== 0) ducks += 1
  })
  expect([live.scene, live.computer, ducks]).toEqual(['pause', 3, 0])
  play(live, 60, () => undefined)
  expect(live.scene).toBe('idle')
})

test('an agent that starts while he is standing about sends him to his desk', async ($, on) => {
  const seen = memory(on)
  engine(on)
  await $.turn.start({ text: '', turnId: 'a', agentId: 'a' })
  for (let i = 0; i < 200; i++) await Promise.resolve()
  expect([seen.at(-1)?.act, seen.at(-1)?.helpers]).toEqual(['team', [0]])
})

test('pondering has the thought and no computer, and he sits down once for the work', () => {
  const PALE = '#c9d6ce'
  for (let t = 0; t < 120; t++) {
    const parts = frame('ponder', t, 2)
    expect(parts.some(([, , w, h, color]) => w === 20 && h === 10 && color === PALE)).toBe(true)
    // Nothing to his right, where every computer is.
    expect(parts.every(([x, , w]) => x + w <= 54)).toBe(true)
  }
  const live = begin(at('idle'))
  let ducks = 0
  let wasDown = false
  const see = (now: Live): void => {
    if (dropOf(now) > 20 && !wasDown) ducks += 1
    wasDown = dropOf(now) > 20
  }
  hear(live, at('ponder', [], 3))
  play(live, 60, see)
  expect([live.scene, ducks]).toEqual(['ponder', 0])
  for (const act of ['read', 'think', 'reply'] as const) {
    hear(live, at(act, [], 3))
    play(live, 75, see)
  }
  expect([live.scene, live.computer, ducks]).toEqual(['reply', 3, 1])
})

test('the helpers are really drawn, and leave when their agents finish', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount(beside(150))
  const count = async (): Promise<number> => (await ui.findAll({ type: 'Box', in: 'clawd' })).length
  const settle = async (ticks: number): Promise<void> => {
    for (let i = 0; i < ticks; i++) await ui.advance(100)
  }
  await $.turn.start({ text: 'hi', turnId: 't1' })
  await settle(20)
  const alone = await count()
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k']) await $.turn.start({ text: '', turnId: id, agentId: id })
  await settle(20)
  const crowded = await count()
  expect([alone, crowded, crowded >= alone + 5 * 18]).toEqual([alone, crowded, true])
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k']) await $.turn.complete({ turnId: id, agentId: id, ...ended })
  await settle(30)
  const after = await count()
  // At the same desk as before, but with all five gone from beside him.
  expect([crowded, after, after <= crowded - 5 * 18]).toEqual([crowded, after, true])
  await ui.unmount()
})
