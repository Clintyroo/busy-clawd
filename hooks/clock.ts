import type { EngineInterface } from 'claude-code'

import type { News } from './news'

/**
 * Everything he waits for while he follows Claude, by its name. There is only ever one of each: being told to wait for it again
 * is to wait for it from then on. A timer stands still while the computer sleeps, and none is left once nothing is waited for.
 */

type Timer = ReturnType<EngineInterface['clock']['after']>
const timers = new Map<string, Timer>()

/** Does this in so many milliseconds, unless it is called off or put off before that. */
export function waitFor($: EngineInterface, name: string, ms: number, then: () => void): void {
  callOff(name)
  timers.set(
    name,
    $.clock.after(ms, () => {
      timers.delete(name)
      then()
    }),
  )
}
export const callOff = (name: string): void => {
  timers.get(name)?.cancel()
  timers.delete(name)
}
export const isWaitingFor = (name: string): boolean => timers.has(name)

// ---- As plain data ----

/** Something to wait for, and what it is news of if nothing else comes first. */
export type Wait = { ms: number; then: News }
export type Waits = Readonly<Record<string, Wait>>
/** The same without some of them. */
export const without = (waits: Waits, ...names: readonly string[]): Waits => (names.some(name => name in waits) ? Object.fromEntries(Object.entries(waits).filter(([name]) => !names.includes(name))) : waits)

const kept = new Map<string, { wait: Wait; timer: Timer }>()
/** Waits for all of these from now on, and for nothing else that it waited for here before. One that is still the very same goes on. */
export function keepTo($: EngineInterface, waits: Waits, hears: (name: string, then: News) => void): void {
  for (const [name, { wait, timer }] of kept) {
    if (waits[name] === wait) continue
    timer.cancel()
    kept.delete(name)
  }
  for (const [name, wait] of Object.entries(waits)) {
    if (kept.has(name)) continue
    const timer = $.clock.after(wait.ms, () => {
      kept.delete(name)
      hears(name, wait.then)
    })
    kept.set(name, { wait, timer })
  }
}
