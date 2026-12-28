import type { EngineInterface } from 'claude-code'

import { dialsNow, turn, turnBack } from './dialled'
import { DIAL_IDS, DIALS, nextTo, setTo } from './dials'
import { CLAY } from './pixels'
import { faded, insideOf, topOf } from './playbill'
import type { Act, Drawn, Lent, Picture, Plain } from './playbill'
import { frame } from './scenes'

/**
 * Timing, a group on the Animations side of his wardrobe: how often he does things, how soon and for how long, with a − and a + for
 * each. Like the rest of the window it is worked out once, and drawn with pictures or as a list.
 */
export const TIMING = 'timing'
const TITLE = 'Timing'
const ABOUT = 'How often, how soon and for how long'

/** A button, and whether that is as far as it goes. Then it stays, or a terminal's keys would end up on another one, and does nothing. */
type Press = Act & { isEnd: boolean }
type Row = { title: string; says: string; isChanged: boolean; less: Press; more: Press }
/** `changed` says how many aren't as they came, if any. */
type Timing = { isOpen: boolean; changed: string; fold: Act; back: Press; rows: readonly Row[] }

export async function timing($: EngineInterface, isOpen: boolean, turnOver: (kind: string) => Promise<unknown>): Promise<Timing> {
  const dials = await dialsNow($)
  const many = Object.keys(dials).length

  return {
    isOpen,
    changed: many === 0 ? '' : `${many} changed`,
    fold: { key: `fold-${TIMING}`, label: TITLE, press: async () => void (await turnOver(TIMING)) },
    back: { key: `back-${TIMING}`, label: 'Back to normal', isEnd: many === 0, press: () => turnBack($) },
    rows: DIAL_IDS.map(id => {
      const { title, steps, comes, less, more } = DIALS[id]
      const is = setTo(id, dials)
      const says = steps.find(([one]) => one === is)?.[1] ?? ''
      const press = (which: 'less' | 'more', does: string, by: -1 | 1): Press => {
        const isEnd = nextTo(id, dials, by) === undefined
        return { key: `${which}-${id}`, label: `${does}, ${says} now${isEnd ? ' (no further)' : ''}`, isEnd, press: () => turn($, id, by) }
      }

      return { title, says, isChanged: is !== comes, less: press('less', less, -1), more: press('more', more, 1) }
    }),
  }
}

/** How wide a row is at most, so that its buttons aren't far from what they are for. */
const WIDEST = 64

// ---- As a list ----

/** How much room there is for what one is set to, so that nothing moves as that changes. */
const ROOM = 16
/**
 * The whole of it. An old Claude Code has buttons that hold nothing but their label (`isOld`), so there each says in words what it
 * does.
 */
export const listTiming = ({ Box, Button, Text }: Plain, { isOpen, changed, fold, back, rows }: Timing, columns: number, isOld: boolean) => {
  const value = ({ says, isChanged }: Row) => (isChanged ? <Text color="claude">{says}</Text> : <Text dimColor>{says}</Text>)
  const button = ({ key, label, press, isEnd }: Press, sign: string) => (
    <Button key={key} plain dimColor={isEnd} label={label} onPress={press}>
      <Text dimColor={isEnd}>{` ${sign} `}</Text>
    </Button>
  )

  return (
    <Box flexDirection="column" marginTop={1}>
      <Button key={fold.key} plain label={`${isOpen ? '▾' : '▸'} ${TITLE}${changed === '' ? '' : `: ${changed}`}`} onPress={fold.press} />
      <Text dimColor>{ABOUT}</Text>
      {isOpen && (
        <Box>
          <Button key={back.key} plain dimColor={back.isEnd} label={back.label} onPress={back.press} />
        </Box>
      )}
      {isOpen &&
        rows.map(row =>
          isOld ? (
            <Box flexDirection="column">
              <Text>
                {row.title} {value(row)}
              </Text>
              {[row.less, row.more].map(({ key, label, press, isEnd }) => (
                <Button key={key} plain dimColor={isEnd} label={label} onPress={press} />
              ))}
            </Box>
          ) : (
            <Box width={Math.min(WIDEST, columns)}>
              <Box flexGrow={1} flexShrink={1} minWidth={0}>
                <Text>{row.title}</Text>
              </Box>
              <Box flexShrink={0}>
                {button(row.less, '-')}
                <Box width={ROOM} justifyContent="center">
                  {value(row)}
                </Box>
                {button(row.more, '+')}
              </Box>
            </Box>
          ),
        )}
    </Box>
  )
}

// ---- With pictures ----

/** The same here, how wide the two buttons are, and how much room there is for a title at least. With less it is above them. */
const [WIDE, BUTTONS, LEAST] = [14, 8.5, 18] as const
/** His clock, as it comes with him when he is out of usage. */
const clock = (): ReturnType<typeof frame> => frame('sleep', 0, 0, undefined, undefined, 0, undefined, false, { cap: 0, clock: { text: '1:00', gone: 0.35, up: 1 } }).filter(([x, , , , color]) => x >= 58 && color !== CLAY)

export const drawTiming = ({ Box, Button, Svg, Text }: Drawn, lent: Lent, { isOpen, changed, fold, back, rows }: Timing) => {
  const small: Picture = lent.pictureOf(TIMING, clock, [66, 30, 34, 18], 4 / 3)
  const button = ({ key, label, press, isEnd }: Press, sign: string) => (
    <Button key={key} label={label} onPress={press}>
      <Text dimColor={isEnd}>{sign}</Text>
    </Button>
  )

  const inside = insideOf(lent)
  const isStacked = inside < LEAST + BUTTONS + WIDE

  return (
    <Box marginBottom={0.5} flexDirection="column" borderStyle="round" borderColor={isOpen ? 'inactive' : 'subtle'} paddingX={1} paddingY={0.4}>
      {topOf(
        { Box, Button, Svg, Text },
        lent,
        { ...fold, label: `${TITLE}, ${changed === '' ? '' : `${changed}, `}${isOpen ? 'unfolded' : 'folded'}` },
        small,
        { title: TITLE, count: changed, isOpen },
        <Text size="footnote" dimColor>
          {ABOUT}
        </Text>,
        8,
      )}
      {isOpen && (
        <Box marginTop={0.6} marginBottom={0.6}>
          <Button key={back.key} plain label={`${back.label}: ${TITLE}${back.isEnd ? ', as it is already' : ''}`} onPress={back.press}>
            <Text size="footnote" dimColor={back.isEnd}>
              {back.label}
            </Text>
          </Button>
        </Box>
      )}
      {isOpen && (
        <Box flexDirection="column" rowGap={isStacked ? 0.6 : 0.4} width={Math.min(WIDEST, inside)}>
          {rows.map(({ title, says, isChanged, less, more }) => (
            <Box {...(isStacked ? { flexDirection: 'column', rowGap: 0.2 } : { alignItems: 'center', columnGap: 1 })}>
              <Box flexGrow={1} flexShrink={1} minWidth={0} paddingLeft={0.7}>
                <Text size="footnote">{title}</Text>
              </Box>
              <Box flexShrink={0} alignItems="center">
                {button(less, '−')}
                <Box width={Math.min(WIDE, inside - BUTTONS)} justifyContent="center">
                  <Text size="footnote" tabular {...(isChanged ? { color: 'claude', weight: 'medium' } : { dimColor: true })}>
                    {says}
                  </Text>
                </Box>
                {button(more, '+')}
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}
