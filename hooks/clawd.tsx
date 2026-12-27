import type { ClientModule, ClientPointerEvent } from 'claude-code'

import type { Doing, Everyone } from '../types'
import { ACROSS, cells, columnsFor, DOWN, marginFor, ROWS } from './cells'
import type { Style } from './cells'
import { greet, isGreeting, press, step, typing } from './clicks'
import { begin, betweenOf, dropOf, FRAME_MS, FRAMES_PER_TICK, hear, idleOf, isMoving, move, putsOffArriving, stillOf, tick, timekeeper, timeOf } from './motion'
import type { Live } from './motion'
import { fitting, paint } from './pixels'
import { deliver } from './post'
import { frame, HEIGHT, HELPER_WIDTH, JUMP, MOST_HELPERS, PER_COLUMN, PER_ROW, WIDTH } from './scenes'
import type { Part } from './scenes'
import { TINY_HOPS } from './tiny'
import { everyoneFrom } from './wardrobe'

/** How many helpers there is room for, and in a terminal what he is made of there. */
type View = { room: number; style?: Style | undefined }
type Props = Doing & View & { most?: number; everyone?: Everyone; arrives?: number }

const draw = (live: Live, { room, style }: View, isStill: boolean): Part[] => {
  paint.isCoarse = style !== undefined
  paint.isCoarsest = style === 'quarters'
  const shown = isStill && live.shown !== undefined ? { act: live.shown.act, t: 18 } : live.shown
  const helpers = isStill ? live.helpers.map(helper => ({ ...helper, age: 60, isBlinking: false, ...(helper.leaving !== undefined && { leaving: helper.cut === undefined ? JUMP : 3 }) })) : typing(live)
  greet(live, isStill)
  const between = isStill ? stillOf(live) : betweenOf(live)

  return frame(live.scene, isStill ? 18 : timeOf(live), live.computer, shown, { helpers, room, most: live.most, tiny: isStill ? live.tiny.map(one => ({ ...one, age: 60, isBlinking: false, ...(one.leaving !== undefined && { leaving: TINY_HOPS }) })) : live.tiny }, dropOf(live), isStill ? undefined : idleOf(live), !isStill && live.lids.shut > 0, between)
}

/** Each drawn Clawd's own progress, kept beside its surface because a surface's state is read-only. */
const lives = new WeakMap<object, { live: Live; view: View }>()
/** What there is to see of a drawing, to tell whether anything changed. In a terminal much of it is too small to. */
const seen = (parts: readonly Part[], { room, style }: View): string => JSON.stringify(style === undefined ? parts : cells(parts, room, style))
/** A press in a terminal, where the app would report it. */
const asInApp = (event: ClientPointerEvent, { room }: View): ClientPointerEvent => ({
  ...event,
  fine: { x: ((event.fine?.x ?? event.x + 0.5) * ACROSS - marginFor(room)) / PER_COLUMN, y: ((event.fine?.y ?? event.y + 0.5) * DOWN) / PER_ROW },
})

/** To three decimals, as the app has it: any more only make the drawing longer. */
const short = (n: number): number => Math.round(n * 1000) / 1000
/**
 * How long a box is that goes from one place to another, in columns or rows, with a `hair` more. The app cuts every place and
 * size off at a 64th of a pixel on the screen, so where one box ends just halfway and the next begins there, they would come
 * apart by a whole one, such as at 125% scaling: his ears off his head, or a line through his hat.
 */
const lengthOf = (from: number, to: number, hair: number): number => short(short(to) - short(from) + hair)

/** What was last drawn, and how it was looked at then. */
type Drawn = { parts: Part[]; view: View }

const Clawd: ClientModule<Props, Drawn> = ({ room, style, most, everyone: kept, arrives, ...doing }, surface) => {
  const { Box, Text } = surface.elements
  const everyone = everyoneFrom(kept)
  let mine = lives.get(surface)

  if (mine === undefined) {
    const fresh = { live: begin(doing, everyone, arrives, most), view: { room, style } as View }
    const { live } = fresh
    mine = fresh
    lives.set(surface, fresh)
    let drawn = ''
    let frames = 0
    const isOnTime = timekeeper(performance.now())
    surface.every(FRAME_MS, () => {
      const isLate = !isOnTime(performance.now())
      if (isLate && putsOffArriving(live)) return
      frames = (frames + 1) % FRAMES_PER_TICK
      const isStill = surface.isMotionReduced
      // He only passes the time while there is someone to see it, and motion is welcome.
      if (frames === 0) tick(live, surface.isWindowFocused && !isStill, fresh.view.room)
      deliver(live, fresh.view.room, isStill)
      move(live, fresh.view.room, isStill)
      step(live, isStill)
      if (isLate) return
      // Between ticks there is only something new to draw while someone is on the move.
      if (frames !== 0 && !isMoving(live) && !isGreeting(live)) return
      const parts = draw(live, fresh.view, isStill)
      const key = seen(parts, fresh.view)

      if (key !== drawn) {
        drawn = key
        surface.setState({ parts, view: fresh.view })
      }
    })
    surface.onPointer(event =>
      press(
        live,
        fresh.view.room,
        fresh.view.style === undefined ? event : asInApp(event, fresh.view),
        () => draw(live, fresh.view, surface.isMotionReduced),
        () => surface.post({ wardrobe: true }),
      ),
    )
  } else {
    mine.live.wants = everyone
    mine.live.most = most ?? MOST_HELPERS
    hear(mine.live, doing)
  }

  // A resize moves his own left edge, so what was drawn for the old width is no use.
  mine.view = { room, style }
  const last = surface.state
  const parts = last?.view.room === room && last.view.style === style ? last.parts : draw(mine.live, mine.view, surface.isMotionReduced)

  if (style !== undefined) {
    return (
      <Box flexDirection="column" width={columnsFor(room)} height={ROWS}>
        {cells(parts, room, style).map(row => (
          <Box height={1}>
            {row.map(({ text, ...colors }) => (
              <Text {...colors}>{text}</Text>
            ))}
          </Box>
        ))}
      </Box>
    )
  }
  const width = WIDTH + room * HELPER_WIDTH

  return (
    <Box width={width / PER_COLUMN} height={HEIGHT / PER_ROW}>
      {fitting(parts).map(([x, y, across, down, color]) => (
        <Box
          position="absolute"
          left={short(x / PER_COLUMN)}
          top={short(y / PER_ROW)}
          width={lengthOf(x / PER_COLUMN, (x + across) / PER_COLUMN, 0.003)}
          height={lengthOf(y / PER_ROW, (y + down) / PER_ROW, 0.001)}
          backgroundColor={color}
        />
      ))}
    </Box>
  )
}

export default Clawd
