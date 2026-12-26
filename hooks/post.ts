import type { Mail } from '../types'
import { isLookingUp } from './clicks'
import { ARRIVES, COMES, fliesFor, landsAt, lastsFor, NEXT, opensAt, READING_STILL, READS, stillAt, thrownFrom } from './mail'
import type { Reading, Show } from './mail'
import { change, COVER, DUCK, FINISH, FRAMES_PER_TICK, isFinished, isSameSeat, isThrough, LINGER, moveHands, newMini, seatOf } from './motion'
import type { Live, Mini } from './motion'
import { handsRest, HOPPER, isFromRight, isScreenAct } from './scenes'

/**
 * When he sends or gets a message, and what cuts it short. It plays over what he is doing: he finishes the movement he is
 * in, his work waits, and then it goes on from there. `mail.ts` has what it looks like. All in tenths of a second.
 */

const FRAME = 1 / FRAMES_PER_TICK
/** A message this old is not played any more: the helper only nods. */
const STALE = 60
/** How much later he may be for something else, and how many frames it takes to put a message away instead. */
const LATE = 8
const AWAY = 14
/** How many frames a plane takes to drop. */
const FALL = 9
/** How long everything stands still for it when nothing may move. */
const STILL = 20
/** The moment to draw a show at. */
const momentOf = (show: Show, isStill: boolean): number => (isStill ? stillAt(show) : show.age)

/** Whether what he is to do next takes him from his work, so that no message may keep him. */
const mustGo = (live: Live): boolean => seatOf(live.wanted, 0) === -1 || !isSameSeat(live) || live.wanted === 'pause' || live.wanted === 'lost'
const isLetter = (mail: Mail): boolean => mail.to === undefined
const helperOf = (live: Live, id: number | undefined): Mini | undefined => live.helpers.find(helper => helper.id === id)
/** Whether there is room for a helper to be seen, now or once it comes up. */
const canSee = (live: Live, room: number, id: number | undefined): boolean => {
  const at = live.helpers.findIndex(helper => helper.id === id)

  return at >= 0 && at < room
}

/** A message gets to a helper, which pops up with it if it had left. */
const arrive = (live: Live, room: number, id: number | undefined, how: Reading['how'], t = 0): void => {
  const helper = helperOf(live, id)
  if (helper === undefined || !canSee(live, room, id)) return
  helper.reads ??= { how, age: 0, t }
  delete helper.awaits
}
/** Whether a message is on its way to a helper. */
const isExpecting = ({ post, planes, show }: Live, id: number): boolean =>
  post.waiting.some(({ mail }) => mail.to === id) || planes.some(({ to, fallen }) => to === id && fallen === undefined) || (show?.to === id && show.isSent !== true && show.away === undefined)

/** Takes in what is new. One letter at a time, and one message for each helper: any more are not played again. */
const takeIn = (live: Live): void => {
  const { post, doing, show } = live
  for (const mail of doing.mail ?? []) {
    if (mail.id <= post.seen) continue
    post.seen = mail.id
    const isPlaying = mail.to === undefined ? post.waiting.some(one => isLetter(one.mail)) || show?.way === 'jelly' || show?.way === 'walk' : isExpecting(live, mail.to) || helperOf(live, mail.to)?.reads !== undefined
    if (!isPlaying) post.waiting.push({ mail, age: 0 })
  }
}
/** Has everyone who is written to there for it: one that had left waits out of sight, even if it has finished again by then. */
const gather = (live: Live): void => {
  const { post, planes, show, helpers, doing } = live
  for (const id of [...post.waiting.map(({ mail }) => mail.to), ...planes.map(({ to }) => to), show?.to]) {
    if (id === undefined || !isExpecting(live, id)) continue
    const helper = helperOf(live, id)
    if (helper === undefined) helpers.push({ ...newMini(id, helpers.length), awaits: true, ...(!doing.helpers.includes(id) && { leaving: 0 }) })
    else if (helper.risen === 0 && helper.reads === undefined) helper.awaits = true
  }
  // Nothing came of it, so whoever has nothing else to do here doesn't come up at all.
  live.helpers = helpers.filter(helper => {
    if (helper.awaits !== true || isExpecting(live, helper.id)) return true
    delete helper.awaits
    return helper.leaving === undefined
  })
}

const readOn = ({ helpers }: Live, isStill: boolean): void =>
  helpers.forEach(helper => {
    const { reads } = helper
    if (reads === undefined) return
    reads.age += FRAME
    reads.t = isStill ? READING_STILL : reads.age
    if (reads.age >= (isStill ? STILL : READS[reads.how])) delete helper.reads
  })
const flyOn = (live: Live, room: number): void => {
  live.planes = live.planes.filter(plane => {
    plane.t += FRAME
    if (plane.fallen === undefined && !canSee(live, room, plane.to)) plane.fallen = 0
    if (plane.fallen !== undefined) return (plane.fallen += 1 / FALL) < 1
    // It sees one coming in, and stops what it is doing.
    if (!plane.isDiving && plane.t >= landsAt(plane) - 1.5) {
      arrive(live, room, plane.to, 'page')
      const reads = helperOf(live, plane.to)?.reads
      if (reads?.how === 'page' && reads.age === 0) reads.age = plane.t - opensAt(plane)
    }
    if (plane.t < opensAt(plane)) return true
    arrive(live, room, plane.to, 'page')
    return false
  })
}

/** The next message that is for a helper, if it is next at all. */
const nextOf = ({ post }: Live): Mail | undefined => post.waiting.find(({ mail }) => !isLetter(mail) && mail === post.waiting[0]?.mail)?.mail
const throwOne = (live: Live, show: Show, to: number): void => {
  const { computer, beat } = live
  const helper = helperOf(live, to)
  live.post.waiting.shift()
  show.age = 0
  live.planes.push({ to, t: 0, flies: fliesFor(helper?.place ?? 0), from: thrownFrom(computer, computer === HOPPER && isFromRight(beat)), isDiving: helper?.awaits === true })
}
const callOne = (live: Live, room: number, show: Show, to: number): void => {
  live.post.waiting.shift()
  Object.assign(show, { age: 0, to, isSeen: canSee(live, room, to), isSent: false })
}
/** He begins with the first that waits. The two ways take turns, but without a mini to be seen it can only be a call. */
const beginShow = (live: Live, room: number, isStill: boolean, from: number): void => {
  const { waiting, turns } = live.post
  const mail = waiting[0]?.mail
  if (mail === undefined) return
  const show: Show = { way: 'call', isGetting: mail.way === 'in', age: from, t: from, over: isStill || from === COMES ? 1 : 0 }
  live.show = show
  live.stop = FINISH
  if (mail.to === undefined) {
    show.way = turns.jelly ? 'jelly' : 'walk'
    turns.jelly = !turns.jelly
    show.t = momentOf(show, isStill)
    waiting.shift()
    return
  }
  const isPlane = turns.plane && canSee(live, room, mail.to)
  if (isPlane || !turns.plane) turns.plane = !turns.plane
  if (isPlane) show.way = 'plane'
  show.t = momentOf(show, isStill)
  if (isStill) {
    // Nothing flies, and it simply has it.
    waiting.shift()
    Object.assign(show, { to: mail.to, isSeen: canSee(live, room, mail.to), isSent: true })
    arrive(live, room, mail.to, isPlane ? 'page' : 'face', READING_STILL)
  } else if (isPlane) throwOne(live, show, mail.to)
  else callOne(live, room, show, mail.to)
}
const endShow = (live: Live): void => {
  delete live.show
  delete live.stop
}
/** His hands while he types to a helper: on the big keyboard one hop, to the other key. */
const type = (live: Live, show: Show): void => {
  const from = live.beat
  if (show.age < 0.5) return
  if (show.age < 8.5) show.keys = from + show.age - 0.5
  else if (show.keys !== undefined) {
    delete show.keys
    if (live.computer === HOPPER) live.beat = handsRest('reply', HOPPER, from + 8) ?? from
  }
}

/** One frame of the message he is at. */
const playOn = (live: Live, room: number, show: Show, isStill: boolean): void => {
  if (show.away === undefined) show.age += FRAME
  show.t = momentOf(show, isStill)
  if (isStill) return show.age - (show.isGetting ? COMES : 0) >= STILL ? endShow(live) : undefined
  if (show.away !== undefined) {
    show.away += 1 / AWAY
    delete show.keys
    // His work comes back as the last of it goes.
    show.isOver = show.away > 0.5
    show.over = show.isOver ? 2 - 2 * show.away : Math.min(1, show.over + 1 / COVER)
    return show.away >= 1 ? endShow(live) : undefined
  }
  const next = nextOf(live)
  if (show.way === 'plane') {
    if (show.age >= NEXT.plane && next?.to !== undefined && canSee(live, room, next.to)) throwOne(live, show, next.to)
    else if (show.age >= lastsFor(show)) endShow(live)
    return
  }
  if (show.isOver === true) {
    show.over -= 1 / COVER
    return show.over <= 0.01 ? endShow(live) : undefined
  }
  show.over = Math.min(1, show.over + 1 / COVER)
  if (show.way === 'call') {
    if (show.isSent !== true) type(live, show)
    if (show.isSent !== true && show.age >= ARRIVES) {
      show.isSent = true
      arrive(live, room, show.to, 'face')
    }
    if (show.age >= NEXT.call && next?.to !== undefined) {
      Object.assign(show, { was: show.to })
      return callOne(live, room, show, next.to)
    }
  }
  if (show.age < lastsFor(show)) return
  show.isOver = true
  // If Claude has moved on to something else on his screen, that is what comes back.
  if (live.wanted === live.scene || !isSameSeat(live) || isThrough(live)) return
  change(live)
  delete live.cover
}

/** Something else can't wait: what is nearly done may finish, and the rest is put away. This is only decided once for each. */
const cutShort = (live: Live): void => {
  const { post, show, planes, wanted, lingered } = live
  // He lingers at his desk at the end of a response anyway, and he celebrates once the last mini has read its message.
  const isDone = wanted === 'done'
  const spare = LATE + (isDone ? Math.max(0, LINGER - lingered) : 0)
  if (show !== undefined && show.isOver !== true) {
    const lasts = isDone && show.way === 'call' && show.isSeen === true && show.isSent !== true ? ARRIVES + READS.face : lastsFor(show) + (show.way === 'plane' ? 0 : COVER * FRAME)
    if (lasts - show.age > spare) show.away = 0
  }
  planes.forEach(plane => {
    if (!isDone || opensAt(plane) + READS.page - plane.t > spare) plane.fallen ??= 0
  })
  post.goingTo = wanted
}

/** One frame of all that goes between him and the others. It comes before the frame's own moving about. */
export const deliver = (live: Live, room: number, isStill: boolean): void => {
  const { post } = live
  takeIn(live)
  gather(live)
  const isGoing = mustGo(live)
  if (!isGoing) delete post.goingTo
  else if (post.goingTo !== live.wanted) cutShort(live)
  // Once he is on his way up from his desk, or off to something else, what he had to send is as good as sent.
  const willSit = live.wanted === 'think' || isScreenAct(live.wanted)
  post.waiting = post.waiting.filter(one => {
    one.age += FRAME
    if (one.age <= STALE && (willSit || one.mail.way === 'in')) return true
    arrive(live, room, one.mail.to, 'nod')
    return false
  })
  if (isStill && isGoing && live.show !== undefined) endShow(live)
  if (isStill) live.planes = []

  readOn(live, isStill)
  flyOn(live, room)
  if (live.show !== undefined) playOn(live, room, live.show, isStill)
  else if (post.waiting.length === 0) delete live.stop
  else if (live.swap === DUCK && seatOf(live.scene, 0) !== -1 && post.waiting[0]?.mail.way === 'in') beginShow(live, room, isStill, COMES)
  else if (live.swap !== undefined || live.finishing !== undefined || isGoing || seatOf(live.scene, 0) === -1 || live.off !== undefined || isLookingUp(live)) delete live.stop
  else {
    if (live.stop === undefined) {
      live.stop = 0
      moveHands(live, false)
    }
    if (isStill || live.stop >= FINISH || isFinished(live)) beginShow(live, room, isStill, post.waiting[0]?.mail.way === 'in' ? COMES - 0.4 : isLetter(post.waiting[0]?.mail ?? { id: 0, way: 'out' }) ? -1.5 : 0)
  }
  live.isMinding = live.wanted === 'done' && (live.planes.length > 0 || live.helpers.some(({ reads }) => reads !== undefined))
}
