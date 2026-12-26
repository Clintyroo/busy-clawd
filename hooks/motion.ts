import type { Doing } from '../types'
import { IDLES } from './idles'
import { handsRest, HEIGHT, isScreenAct, JUMP, restOf } from './scenes'
import type { Between, Helper, Idle, Scene, Shown } from './scenes'

/** He moves thirty times a second, and does everything else at a third of that. */
export const FRAME_MS = 33
export const FRAMES_PER_TICK = 3

/** Tenths of a second each scene stays up at least, so quick steps don't make him flicker. */
const LEAST_THINKING = 8
const LEAST_WORKING = 15
const LEAST_DONE = 12
const DONE_FOR = 28
/** How long he stays at his desk once a response is over, in case another message is already waiting. */
const LINGER = 10
/** How long he waits at his desk after an interruption before he gets up, in tenths of a second. */
export const PAUSE_FOR = 300
const ASLEEP_AFTER = 3000
/** Tenths of a second until he first finds something to do, counted from the end of a response, and between one and the next. */
const FIRST_IDLE = 40
const IDLE_GAP = 400
/** He does this many other things before he does the same one again. */
const REMEMBERS = 12

/** Frames each move takes: popping up, ducking down behind the message box, and walking along. */
const RISE = 13
const DUCK = 8
const WALK = 21
/**
 * Frames he has at most to finish what he is in the middle of before he does something else: a hop to land, a line to be
 * written. Then how many it takes to put away what he was passing the time with, for his thought to come or go, and for
 * the next screen to come down over the last one.
 */
export const FINISH = 15
const PUT_AWAY = 12
const ALOFT = 6
const COVER = 6
/** How far down hides a helper, and how many frames it waits for the one before it to be on its way up. */
const HELPER_HEIGHT = 16
const APART = 4
/** What he is busy with before he can stand about after a response, in tenths of a second: lingering, changing seat, then celebrating. */
const WINDING_DOWN = LINGER + Math.round((DUCK + RISE) / FRAMES_PER_TICK) + DONE_FOR

/** Tenths of a second a blink lasts, and the least and most between two. One in five is a double. */
const BLINK = 2
const BLINK_GAP = [30, 70] as const
const DOUBLE_GAP = 2
const DOUBLES = 0.2

/** Someone's eyelids: how long they stay shut, how long until the next blink, and whether that one is a second. */
type Lids = { shut: number; next: number; isSecond: boolean }
const gap = (): number => BLINK_GAP[0] + Math.floor(Math.random() * (BLINK_GAP[1] - BLINK_GAP[0] + 1))
const lids = (): Lids => ({ shut: 0, next: gap(), isSecond: false })
/** Everyone blinks in their own time, never quite evenly. */
const blink = (eyes: Lids): void => {
  if (eyes.shut > 0) {
    eyes.shut -= 1
    return
  }
  eyes.next -= 1
  if (eyes.next > 0) return
  const isDouble = !eyes.isSecond && Math.random() < DOUBLES
  Object.assign(eyes, { shut: BLINK, next: isDouble ? DOUBLE_GAP : gap(), isSecond: isDouble })
}

/** A helper on the move: how far it has come up, walked and ducked, in frames, and between which places. */
type Mini = Helper & { from: number; to: number; risen: number; walked: number; ducked: number; lids: Lids }
export type Live = {
  doing: Doing
  wanted: Scene
  scene: Scene
  since: number
  /** How far into that tenth of a second he is, for the jump. */
  part: number
  isTicked?: boolean
  computer: number
  /** How far along his hands are, and whether they have stopped so he can move on. */
  beat: number
  isResting?: boolean
  /** Whether he is to stop typing for a moment, at the next place his hands can, because someone clicked him. */
  isLookingUp?: boolean
  /** Frames he has been finishing off, once there is something else for him to do. */
  finishing?: number
  /** Frames his thought or his snores have been coming, or have left to go. */
  aloft: number
  /** The last screen, while the next comes down over it, and for how many frames it has. */
  cover?: { from: Shown | undefined; for: number }
  helpers: Mini[]
  lids: Lids
  /** Tenths of a second he has been sitting on at his desk with the response over. */
  lingered: number
  /** Frames into ducking down here and popping up at another seat. */
  swap?: number
  shown?: Shown
  /** What he is passing the time with, how many frames he has been putting it away, how long until the next, and what he did lately. */
  idle?: Idle & { away?: number }
  untilIdle: number
  lately: number[]
}

/** Starts off quickly, goes a touch too far and settles. */
const popUp = (p: number): number => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2
const duck = (p: number): number => p * p
const stroll = (p: number): number => (1 - Math.cos(p * Math.PI)) / 2

const leastFor = (scene: Scene): number => {
  if (scene === 'think' || scene === 'ponder') return LEAST_THINKING
  if (scene === 'done') return LEAST_DONE

  return isScreenAct(scene) ? LEAST_WORKING : 0
}
/** Whether something hangs over his head, a thought or his snores, and how far it comes. */
const hasAloft = (scene: Scene): boolean => scene === 'think' || scene === 'ponder' || scene === 'sleep'
const fullAloft = (scene: Scene): number => (hasAloft(scene) ? ALOFT : 0)
/** Where a scene has him: at one of the computers, or -1 for standing about. */
const seatOf = (scene: Scene, computer: number): number => (scene === 'think' || scene === 'pause' || isScreenAct(scene) ? computer : -1)
const isSameSeat = (live: Live): boolean => seatOf(live.scene, live.computer) === seatOf(live.wanted, live.doing.computer)
/** Whether he has to stay as he is a little longer: he has only just started, or the response may not really be over. */
const isHeld = (live: Live): boolean => live.since < leastFor(live.scene) || (live.lingered > 0 && live.lingered < LINGER)
/** Whether nothing he was at is left half done. */
const isFinished = (live: Live): boolean => {
  if (live.cover !== undefined || live.idle !== undefined) return false
  if (hasAloft(live.scene)) return live.aloft === 0
  if (live.scene === 'done') return live.since >= JUMP

  return !isScreenAct(live.scene) || (live.isResting === true && (live.shown === undefined || restOf(live.shown) === live.shown.t))
}

/** Puts something else on his screen, over what was there. */
const show = (live: Live, shown: Shown | undefined): void => {
  live.cover = { from: live.shown, for: 0 }
  if (shown === undefined) delete live.shown
  else live.shown = shown
}
/** Puts his own last work on his screen, unless it is there already: an empty prompt if he has done none. */
const recall = (live: Live): void => {
  const { task } = live.doing
  if (live.shown?.act !== (task ?? undefined)) show(live, task === null ? undefined : { act: task, t: 100 })
  if (live.shown !== undefined) live.shown.t = restOf(live.shown)
}
const change = (live: Live): void => {
  // However long he took to finish comes out of what follows, so his first idle, getting up and falling asleep are no later.
  const took = Math.round((live.finishing ?? 0) / FRAMES_PER_TICK)
  live.untilIdle = Math.max(0, FIRST_IDLE - (live.scene === 'done' ? WINDING_DOWN : took))
  // His hands go on from where they stopped, if it is the same computer.
  live.beat = live.computer === live.doing.computer ? (handsRest(live.scene, live.computer, live.beat) ?? 0) : 0
  live.scene = live.wanted
  live.computer = live.doing.computer
  live.since = live.scene === 'pause' || live.scene === 'idle' ? took : 0
  live.aloft = 0
  delete live.idle
  delete live.finishing
  delete live.isResting
  delete live.cover
  if (isScreenAct(live.scene) && live.shown?.act !== live.scene) show(live, { act: live.scene, t: 0 })
  // He thinks over the last thing he really did, even one too quick to have been shown.
  if (live.scene === 'think' || live.scene === 'pause') recall(live)
  // Out of sight, or on his feet, there is no screen to see changing.
  if (live.swap !== undefined || seatOf(live.scene, 0) === -1) delete live.cover
}

/** Everyone already in place, for when he is first drawn. */
export const begin = (doing: Doing): Live => {
  // A celebration that is already over isn't played again when he is redrawn.
  const scene = doing.act === 'done' ? 'idle' : doing.act
  const live: Live = { doing, wanted: scene, scene, since: 0, part: 0, beat: 0, aloft: 0, lingered: 0, computer: doing.computer, helpers: [], lids: lids(), untilIdle: FIRST_IDLE, lately: [] }
  change(live)
  delete live.cover
  live.aloft = fullAloft(scene)
  live.helpers = doing.helpers.map((id, i) => ({ id, age: 0, place: i, from: i, to: i, risen: RISE, walked: WALK, ducked: 0, lids: lids() }))

  return live
}

/** Takes in what he was just told: his next scene, and who is working for him now. */
export const hear = (live: Live, doing: Doing): void => {
  if (live.doing.act !== doing.act) live.wanted = doing.act
  live.doing = doing
  live.helpers.forEach(helper => {
    if (!doing.helpers.includes(helper.id)) helper.leaving ??= 0
    else if (helper.ducked === 0) delete helper.leaving
  })
  doing.helpers.forEach(id => {
    const place = live.helpers.length
    if (!live.helpers.some(helper => helper.id === id)) live.helpers.push({ id, age: 0, place, from: place, to: place, risen: 0, walked: WALK, ducked: 0, lids: lids() })
  })
}

/** Woken by a click: up, with five more quiet minutes before he next falls asleep. */
export const wake = (live: Live): void => {
  live.wanted = 'idle'
  change(live)
  live.untilIdle = IDLE_GAP
}

/** Passes the time while there is nothing to do: a small thing now and then, and none while nobody is looking. */
const passTime = (live: Live, isWatched: boolean): void => {
  if (live.idle !== undefined) {
    if (live.idle.away !== undefined) return
    live.idle.t += 1
    if (live.idle.t < (IDLES[live.idle.which]?.lasts ?? 0)) return
    delete live.idle
    live.untilIdle = IDLE_GAP
  } else if (live.untilIdle > 0) live.untilIdle -= 1
  else if (isWatched) {
    const fresh = IDLES.map((_, i) => i).filter(i => !live.lately.includes(i))
    const which = fresh[Math.floor(Math.random() * fresh.length)] ?? 0
    live.idle = { which, t: 0 }
    live.lately = [which, ...live.lately].slice(0, REMEMBERS)
  }
}

/** Moves his hands on, and stops them at the first place they can once he is finishing off or looking up. */
const moveHands = (live: Live, isWorking: boolean): void => {
  if (isWorking && live.isResting !== true) live.beat += 1
  const rest = live.finishing === undefined && live.isLookingUp !== true ? undefined : handsRest(live.scene, live.computer, live.beat)
  if (rest === undefined || live.isResting === true) return
  live.beat = rest
  live.isResting = true
}
/** Sees whether he is to do something else, always the latest he was told, and does it once he has finished what he is at. */
const moveOn = (live: Live): void => {
  if (live.wanted === live.scene && isSameSeat(live)) {
    delete live.finishing
    if (live.isLookingUp !== true) delete live.isResting
    // What he did may have been too quick to show, but it is still what he is thinking over now.
    if (live.scene === 'think' && live.cover === undefined) recall(live)
    return
  }
  // He starts finishing before the least time is up, so that a quick step doesn't hold up the next.
  const early = isScreenAct(live.scene) ? FINISH : hasAloft(live.scene) ? ALOFT : 0
  if (live.finishing === undefined) {
    if (live.since < leastFor(live.scene) - early / FRAMES_PER_TICK) return
    live.finishing = 0
    if (live.idle !== undefined && live.idle.away === undefined) Object.assign(live.idle, { t: live.idle.t + 1, away: 0 })
    moveHands(live, false)
  }
  if (isHeld(live) || (live.finishing < FINISH && !isFinished(live))) return
  if (isSameSeat(live)) change(live)
  else live.swap = 0
}

/** Everything but moving about, a tenth of a second at a time. */
export const tick = (live: Live, isWatched = true): void => {
  live.helpers.forEach(helper => {
    helper.age += 1
    blink(helper.lids)
    helper.isBlinking = helper.lids.shut > 0
  })
  blink(live.lids)
  // Nothing else gets going until he is up.
  if (live.swap !== undefined) return
  live.since += 1
  live.part = 0
  live.isTicked = true
  // His screen and his hands only move on while he works, so they hold still while he thinks and then carry on.
  const isWorking = isScreenAct(live.scene)
  if (isWorking && live.finishing === undefined && live.shown !== undefined) live.shown.t += 1
  moveHands(live, isWorking)

  if (live.scene === 'done' && live.wanted === 'done' && live.since >= DONE_FOR) live.wanted = 'idle'
  if (live.scene === 'pause' && live.wanted === 'pause' && live.since >= PAUSE_FOR) live.wanted = 'idle'
  if (live.scene === 'idle' && live.wanted === 'idle') {
    passTime(live, isWatched)
    if (live.since >= ASLEEP_AFTER && live.idle === undefined) live.wanted = 'sleep'
  }

  // A response is only really over once nothing else is waiting, so he gives it a moment before he gets up to celebrate.
  const isLingering = live.wanted === 'done' && seatOf(live.scene, live.computer) !== -1
  live.lingered = isLingering ? live.lingered + 1 : 0
  moveOn(live)
}

/** One frame of finishing off: what is on his screen runs on to its end, and whatever he was passing the time with goes away. */
const finish = (live: Live): void => {
  if (live.idle?.away !== undefined) {
    live.idle.away += 1
    if (live.idle.away >= PUT_AWAY) {
      delete live.idle
      live.untilIdle = IDLE_GAP
    }
  }
  if (live.finishing === undefined) return
  const left = FINISH - live.finishing
  live.finishing += 1
  if (left <= 0 || !isScreenAct(live.scene) || live.shown === undefined) return
  const togo = restOf(live.shown) - live.shown.t
  if (togo > 0) live.shown.t += Math.ceil(togo / left)
}
/** One frame of his thought coming or going, and of the next screen coming down over the last. */
const passOver = (live: Live): void => {
  // On his way up it waits until he is nearly there.
  const isThere = hasAloft(live.scene) && live.finishing === undefined && (live.swap === undefined || live.swap > DUCK + RISE - ALOFT)
  live.aloft = Math.max(0, Math.min(ALOFT, live.aloft + (isThere ? 1 : -1)))
  if (live.cover !== undefined && ++live.cover.for >= COVER) delete live.cover
}

/** One frame of moving about. With motion turned down, everyone is simply where they are going. */
export const move = (live: Live, room: number, isStill: boolean): void => {
  if (live.swap === undefined) live.part += live.isTicked === true ? 0 : 1 / FRAMES_PER_TICK
  live.isTicked = false
  live.helpers.forEach(helper => {
    if (helper.leaving !== undefined) helper.leaving += 1 / FRAMES_PER_TICK
  })
  if (isStill) {
    // Nothing to finish or to cross over: he is at the next thing as soon as he may be.
    if (live.swap !== undefined || (live.finishing !== undefined && !isHeld(live))) change(live)
    delete live.swap
    delete live.cover
    live.aloft = fullAloft(live.scene)
  } else {
    if (live.swap !== undefined) {
      live.swap += 1
      if (live.swap === DUCK) change(live)
      if (live.swap >= DUCK + RISE) delete live.swap
    } else finish(live)
    passOver(live)
  }

  live.helpers = live.helpers.filter(({ leaving, risen, ducked }) => (leaving ?? 0) < JUMP || (risen > 0 && ducked < DUCK && !isStill))
  live.helpers.forEach((helper, i) => {
    const before = live.helpers[i - 1]

    if (isStill) Object.assign(helper, { place: i, from: i, to: i, walked: WALK, risen: i < room ? RISE : 0 })
    else if (helper.risen === 0) {
      // Out of sight until there is a place free, then up into it, just after the one before.
      Object.assign(helper, { place: i, from: i, to: i })
      if (i < room && (before === undefined || (before.place <= i - 1 && before.risen >= APART))) helper.risen = 1
    } else {
      if (helper.risen < RISE) helper.risen += 1
      if (helper.to !== i) Object.assign(helper, { from: helper.place, to: i, walked: 0 })
      if (helper.walked < WALK) {
        helper.walked += 1
        helper.place = helper.walked === WALK ? i : helper.from + (i - helper.from) * stroll(helper.walked / WALK)
      }
      if ((helper.leaving ?? 0) >= JUMP) helper.ducked += 1
    }
    helper.isHidden = helper.risen === 0
    helper.drop = HELPER_HEIGHT * (helper.ducked > 0 ? duck(Math.min(1, helper.ducked / DUCK)) : 1 - popUp(helper.risen / RISE))
    helper.stride = helper.walked < WALK ? 1 + (Math.floor(helper.walked / 3) % 2) : 0
  })
}

/** The sparks are over before he has landed for good. */
const isJumping = ({ scene, since }: Live): boolean => scene === 'done' && since <= JUMP

export const isMoving = (live: Live): boolean =>
  live.swap !== undefined ||
  live.finishing !== undefined ||
  live.cover !== undefined ||
  live.aloft !== fullAloft(live.scene) ||
  isJumping(live) ||
  live.idle !== undefined ||
  live.helpers.some(({ risen, walked, leaving }) => (risen > 0 && risen < RISE) || walked < WALK || leaving !== undefined)
/** What he is passing the time with, drawn as finely as his jump. Once he is putting it away it goes no further. */
export const idleOf = ({ idle, part }: Live): Idle | undefined =>
  idle && (idle.away === undefined ? { which: idle.which, t: idle.t + part } : { which: idle.which, t: idle.t, into: 1 - stroll(idle.away / PUT_AWAY) })
/** The time to draw him at. Only the jump is drawn finer than a tenth of a second. */
export const timeOf = (live: Live): number => live.since + (isJumping(live) ? live.part : 0)
/** Where he is between what he was doing and what is next. */
export const betweenOf = ({ beat, isResting, cover, aloft }: Live): Between => ({
  beat,
  isResting: isResting === true,
  cover: cover && { from: cover.from, by: cover.for / COVER },
  aloft: aloft / ALOFT,
})

/** How far down behind the message box he is himself. */
export const dropOf = ({ swap }: Live): number =>
  swap === undefined ? 0 : HEIGHT * (swap < DUCK ? duck(swap / DUCK) : 1 - popUp((swap - DUCK) / RISE))
