import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { BLOCKS, columnsFor, DOTS, ROWS } from './cells'
import { CREWS } from './crews'
import { CLAY, INK } from './pixels'

// The whole of him in a terminal: where he stands, what he is made of, what he hears, and his wardrobe.

const beside = ({ floatColumns = 40, floatRows = 8 } = {}) =>
  ({
    plugin: 'busy-clawd',
    component: 'BesidePrompt',
    requestId: 'site:beside-prompt',
    props: { maxColumns: 50, floatRows, floatColumns, isWorking: false, view: {} },
    surface: 'terminal',
  }) as const
const GHOSTTY = { TERM: 'xterm-ghostty' }
const engine = (on: On, variables: Record<string, string> = GHOSTTY, isPlaced = true): { opened: unknown[]; commands: unknown[]; toasts: unknown[]; clock: ReturnType<typeof mock.clock> } => {
  const [opened, commands, toasts]: [unknown[], unknown[], unknown[]] = [[], [], []]
  const clock = mock.clock(on, { now: 1_000_000 })
  mock.env(on, variables)
  mock.store(on)
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.message', (_, e, next) => next(e))
  on('ui.open', (_, e) => {
    opened.push(e)
    return { value: isPlaced ? { isPlaced } : { isPlaced, reason: 'nowhere' } }
  })
  on('ui.toast', (_, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  on('command.register', (_, e) => {
    commands.push(e)
    return { value: { command: e.name } }
  })
  on('agent.list', () => ({ value: [] }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  return { opened, commands, toasts, clock }
}
const wait = async (ui: { advance: (ms: number) => Promise<unknown> }, tenths: number): Promise<void> => {
  for (let i = 0; i < tenths; i++) await ui.advance(100)
}
/** Has him turn up, which he only does once, so that from the next time on he just stands there. */
const turnUp = async ($: Engine, { clock }: { clock: ReturnType<typeof mock.clock> }): Promise<void> => {
  const ui = await $.ui.mount(beside())
  await clock.advance(3000)
  await ui.unmount()
}
type Drawn = { find: (query: { type: 'Client' }) => Promise<unknown>; findAll: (query: { type: 'Text' | 'Box'; in: string }) => Promise<readonly { text: string; props: Record<string, unknown> }[]> }
const textsOf = async (ui: Drawn) => ui.findAll({ type: 'Text', in: 'clawd-0' })
/** Everything he is made of, in one line, and only what has his eyes in it. */
const lineOf = async (ui: Drawn): Promise<string> => (await textsOf(ui)).map(({ text }) => text).join('')
const lookOf = async (ui: Drawn): Promise<string> => JSON.stringify((await textsOf(ui)).filter(({ props }) => props.color === INK || props.backgroundColor === INK).map(({ text, props }) => [text, props.color]))

test('in a terminal he is nothing but characters, as wide and as high as he says', async ($, on) => {
  const seen = engine(on)
  await turnUp($, seen)
  const ui = await $.ui.mount(beside())
  await wait(ui, 2)
  const line = await lineOf(ui)
  expect([...line].length).toBe(ROWS * columnsFor(1))
  expect([...line].every(one => BLOCKS.includes(one))).toBe(true)
  expect((await textsOf(ui)).some(({ props }) => props.color === CLAY || props.backgroundColor === CLAY)).toBe(true)
  // Whatever he doesn't cover shows what is behind it.
  expect((await ui.findAll({ type: 'Box', in: 'clawd-0' })).some(({ props }) => 'backgroundColor' in props)).toBe(false)
  expect((await ui.find({ type: 'Client' }))?.props).toMatchObject({ width: columnsFor(1), height: ROWS })
  await ui.unmount()
})

test('without room for him he stays away, and with less room his mini does', async ($, on) => {
  engine(on)
  for (const [room, columns] of [[{ floatRows: 5 }, undefined], [{ floatColumns: 26 }, undefined], [{ floatColumns: 27 }, columnsFor(0)], [{ floatColumns: 36 }, columnsFor(0)], [{ floatColumns: 37 }, columnsFor(1)]] as const) {
    const ui = await $.ui.mount(beside(room))
    expect([room, (await ui.find({ type: 'Client' }))?.props.width]).toEqual([room, columns])
    expect(await ui.keepsBeneath()).toBe(columns === undefined)
    await ui.unmount()
  }
})

test('he follows a response there too, with a mini beside him while an agent works', async ($, on) => {
  const seen = engine(on)
  await turnUp($, seen)
  const ui = await $.ui.mount(beside())
  const pass = async (tenths: number): Promise<void> => {
    for (let i = 0; i < tenths; i++) await ui.advance(100)
  }
  /** Whether there is anything at all where the mini would be. */
  const hasMini = async (): Promise<boolean> => {
    const line = [...(await lineOf(ui))]
    return line.some((one, i) => i % columnsFor(1) < columnsFor(1) - columnsFor(0) && one !== ' ')
  }
  await wait(ui, 2)
  const standing = await lineOf(ui)
  await $.turn.start({ text: 'hi', turnId: 't1' })
  await pass(20)
  expect(await lineOf(ui)).not.toBe(standing)
  expect(await hasMini()).toBe(false)
  await $.turn.start({ text: '', turnId: 'a', agentId: 'a' })
  await pass(20)
  expect(await hasMini()).toBe(true)
  await $.turn.complete({ turnId: 'a', agentId: 'a', reason: 'answer', answer: 'done', durationMs: 1, isAborted: false })
  await pass(60)
  expect(await hasMini()).toBe(false)
  await ui.unmount()
})

test('a press on him gets a smile, with or without the fraction of a cell, and one beside him nothing', async ($, on) => {
  const { clock } = engine(on)
  await turnUp($, { clock })
  for (const [x, y, isHim, fine] of [[19, 4, true, undefined], [19, 4, true, { x: 19.4, y: 4.6 }], [30, 1, false, undefined], [2, 4, false, undefined]] as const) {
    const ui = await $.ui.mount(beside())
    await ui.advance(100)
    const before = await lookOf(ui)
    await ui.pointer({ type: 'down', x, y, button: 'right', ...(fine && { fine }) })
    await ui.advance(300)
    expect([x, y, await lookOf(ui)]).toEqual([x, y, before])
    await ui.pointer({ type: 'down', x, y, button: 'left', ...(fine && { fine }) })
    await ui.advance(300)
    expect([x, y, (await lookOf(ui)) !== before]).toEqual([x, y, isHim])
    await ui.unmount()
  }
})

for (const [style, isOne] of [['dots', (one: string) => DOTS.includes(one)], ['quarters', (one: string) => ' ▀▄▌▐▚▞▘▝▖▗▛▜▙▟█'.includes(one)]] as const) test(`he can be made of ${style} instead`, { options: { style } }, async ($, on) => {
  const seen = engine(on)
  await turnUp($, seen)
  const ui = await $.ui.mount(beside())
  await wait(ui, 2)
  const line = await lineOf(ui)
  expect([...line].every(isOne)).toBe(true)
  expect(line.trim().length > 0).toBe(true)
  await ui.unmount()
})

test('the app draws him as it always has, whatever he is made of in a terminal', { options: { style: 'dots' } }, async ($, on) => {
  const seen = engine(on)
  await turnUp($, seen)
  const ui = await $.ui.mount({ ...beside({ floatColumns: 150, floatRows: 14 }), surface: 'desktop' })
  await wait(ui, 2)
  expect(await ui.findAll({ type: 'Text', in: 'clawd-0' })).toHaveLength(0)
  expect((await ui.findAll({ type: 'Box', in: 'clawd-0' })).some(({ props }) => props.backgroundColor === CLAY)).toBe(true)
  await ui.unmount()
})

for (const [variables, isOne] of [[GHOSTTY, (one: string) => BLOCKS.includes(one)], [{ TERM: 'xterm-256color', TERM_PROGRAM: 'vscode' }, (one: string) => ' ▀▄▌▐▚▞▘▝▖▗▛▜▙▟█'.includes(one)], [{ TERM: 'xterm-256color', WT_SESSION: 'x' }, (one: string) => ' ▀▄▌▐▚▞▘▝▖▗▛▜▙▟█'.includes(one)]] as const)
  test(`left to himself he is made of what ${JSON.stringify(variables)} is sure to have`, async ($, on) => {
    const seen = engine(on, variables)
    await turnUp($, seen)
    const ui = await $.ui.mount(beside())
    await wait(ui, 2)
    await $.turn.start({ text: 'hi', turnId: 't1' })
    await wait(ui, 20)
    const line = await lineOf(ui)
    expect([...line].every(isOne)).toBe(true)
    // With blocks there are some that quarters don't have, or it wouldn't tell them apart.
    expect([...line].some(one => !' ▀▄▌▐▚▞▘▝▖▗▛▜▙▟█'.includes(one))).toBe(variables === GHOSTTY)
    await ui.unmount()
  })

test('however wide the terminal is he asks for no more than it lets him have, with one mini', async ($, on) => {
  engine(on)
  // What Claude Code says at 80, 100, 120 and 160 columns.
  for (const maxColumns of [19, 33, 40, 53]) {
    const ui = await $.ui.mount({ ...beside(), props: { ...beside().props, maxColumns } })
    const boxes = await ui.findAll({ type: 'Box' })
    const his = boxes.find(({ props }) => props.position === 'absolute')?.props
    expect([maxColumns, his]).toEqual([maxColumns, expect.objectContaining({ anchor: 'above', right: 3, bottom: 0, width: columnsFor(1), height: ROWS })])
    // His own cell takes nothing from the message box, and he only ever stands above it.
    expect(boxes.some(({ props }) => props.width === 0 && props.height === 0)).toBe(true)
    expect(3 + columnsFor(1) <= 40).toBe(true)
    await ui.unmount()
  }
})

test('he turns up there as well, and only once', async ($, on) => {
  const { clock } = engine(on)
  const ui = await $.ui.mount(beside())
  const looks = new Set<string>()
  for (let i = 0; i < 20; i++) {
    looks.add(await lineOf(ui))
    await ui.advance(100)
  }
  expect(looks.size > 4).toBe(true)
  await clock.advance(3000)
  await ui.unmount()
  const again = await $.ui.mount(beside())
  await again.advance(34)
  const line = await lineOf(again)
  expect(line.trim().length > 0).toBe(true)
  await again.advance(300)
  expect(await lineOf(again)).toBe(line)
  await again.unmount()
})

const START = { cwd: '/', surface: 'terminal', isInteractive: true } as const
const typed = (isFullscreen: boolean) => ({ command: 'clawd', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen, columns: 120 } }) as const

test('`/clawd` is there from the start, and opens the wardrobe where it can be used by keyboard', async ($, on) => {
  const { opened, commands } = engine(on)
  await $.session.start(START)
  expect(commands).toEqual([expect.objectContaining({ name: 'clawd', immediate: true })])
  expect((await $.command.run(typed(true))).text).toBe(undefined)
  expect(opened).toEqual([expect.objectContaining({ id: 'wardrobe', focus: true, closeOnEscape: true })])
})

test('in the classic layout, where he has no place, it says in one line how to get one, and opens nothing', async ($, on) => {
  const { opened } = engine(on)
  await $.session.start(START)
  const { text = '' } = await $.command.run(typed(false))
  expect(text).toContain('/tui fullscreen')
  expect(text.includes('\n')).toBe(false)
  expect(opened).toEqual([])
})

test('in the app it opens the same window as a right-click on him, and takes no keys', async ($, on) => {
  const { opened } = engine(on)
  await $.session.start({ ...START, surface: 'desktop' })
  // The app has no layout of its own to speak of.
  expect((await $.command.run(typed(false))).text).toBe(undefined)
  const ui = await $.ui.mount({ ...beside({ floatColumns: 150, floatRows: 14 }), surface: 'desktop' })
  await ui.post({ wardrobe: true })
  expect(opened).toHaveLength(2)
  expect(opened[1]).toEqual(opened[0])
  expect(opened[0]).toEqual({ id: 'wardrobe', title: 'Clawd’s wardrobe', columns: 72 })
  await ui.unmount()
})

test('where nothing can be opened it says so', async ($, on) => {
  engine(on, {}, false)
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  expect((await $.command.run(typed(false))).text).toContain('can’t be opened here')
})

test('a right-click on him opens it as well, and one beside him does not', async ($, on) => {
  const seen = engine(on)
  const { opened } = seen
  await turnUp($, seen)
  await $.session.start(START)
  const ui = await $.ui.mount(beside())
  await wait(ui, 2)
  await ui.pointer({ type: 'down', x: 30, y: 1, button: 'right' })
  await ui.advance(100)
  expect(opened).toEqual([])
  await ui.pointer({ type: 'down', x: 19, y: 4, button: 'right' })
  await ui.advance(100)
  expect(opened).toHaveLength(1)
  await ui.unmount()
})

test('where a right-click may not open anything it says what to type', async ($, on) => {
  const { opened, toasts } = engine(on, GHOSTTY, false)
  await $.session.start(START)
  const ui = await $.ui.mount(beside())
  await ui.post({ wardrobe: true })
  await ui.advance(100)
  expect(opened).toHaveLength(1)
  expect(toasts).toEqual([expect.stringContaining('/clawd')])
  await ui.unmount()
})

const pane = (placement: 'dock' | 'inline', isFocused = true) =>
  ({
    plugin: 'busy-clawd',
    component: 'Pane',
    requestId: 'wardrobe',
    props: { title: 'Clawd’s wardrobe', isFocused, bodyColumns: 38, placement, scroll: { offset: 0, bodyRows: 30 }, view: {} },
    surface: 'terminal',
  }) as const

test('in his wardrobe everything is a button, and what is picked is on him at once', async ($, on) => {
  const seen = engine(on)
  await turnUp($, seen)
  await $.session.start(START)
  const him = await $.ui.mount(beside())
  await wait(him, 2)
  const bare = JSON.stringify((await textsOf(him)).map(({ text, props }) => [text, props]))
  for (const placement of ['dock', 'inline'] as const) {
    const ui = await $.ui.mount(pane(placement))
    const picture = async (): Promise<string> => JSON.stringify((await ui.findAll({ type: 'Text' })).filter(({ props }) => props.color !== undefined || props.backgroundColor !== undefined).map(({ text, props }) => [text, props]))
    const before = await picture()
    // Beside the chat it stands in front of him, so there is a picture of him in it.
    expect([placement, before.includes(CLAY)]).toEqual([placement, placement === 'dock'])
    await ui.press({ key: 'tab-crews' })
    const buttons = async (): Promise<unknown[]> => (await ui.findAll({ type: 'Button' })).map(({ key }) => key)
    const keys = await buttons()
    expect(keys.length > 25).toBe(true)
    await ui.press({ key: 'crew-pirates' })
    await him.advance(200)
    expect(JSON.stringify((await textsOf(him)).map(({ text, props }) => [text, props])) === bare).toBe(false)
    expect((await ui.find({ key: 'crew-pirates' }))?.props.label).toBe(`${CREWS.pirates?.name} (on)`)
    if (placement === 'dock') expect((await picture()) === before).toBe(false)
    // Nothing new before any of them, or the keys would end up on another one.
    expect((await buttons()).slice(0, keys.length)).toEqual(keys)
    await ui.press({ key: 'who-2' })
    expect((await ui.find({ key: 'who-2' }))?.props.label).toBe('Mini 2 (on)')
    if (placement === 'dock') expect((await picture()).includes(CLAY)).toBe(true)
    await ui.press({ key: 'undress-all' })
    expect(await buttons()).toEqual(keys)
    await ui.press({ key: 'who-0' })
    await him.advance(200)
    await ui.unmount()
  }
  await him.unmount()
})

test('it says which keys to use, and how to get them if they are still with the message box', async ($, on) => {
  engine(on)
  const says = async (isFocused: boolean): Promise<string> => {
    const ui = await $.ui.mount(pane('inline', isFocused))
    const [first] = await ui.findAll({ type: 'Text' })
    await ui.unmount()
    return first?.text ?? ''
  }
  expect(await says(true)).toContain('Esc')
  expect(await says(false)).toContain('ctrl+x tab')
})

test('without the variables, or without a way to add a command, he is there all the same', async ($, on) => {
  const clock = mock.clock(on, { now: 1_000_000 })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('agent.list', () => ({ value: [] }))
  on('env.get', () => ({ deny: 'no' }))
  on('command.register', () => ({ deny: 'taken' }))
  await $.session.start(START)
  await turnUp($, { clock })
  const ui = await $.ui.mount(beside())
  await wait(ui, 2)
  expect((await lineOf(ui)).trim().length > 0).toBe(true)
  await ui.unmount()
})
