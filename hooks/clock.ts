import type { EngineInterface } from 'claude-code'

/**
 * Everything he waits for while he follows Claude, by its name. There is only ever one of each: being told to wait for it again
 * is to wait for it from then on. A timer stands still while the computer sleeps, and none is left once nothing is waited for.
 */
const timers = new Map<string, ReturnType<EngineInterface['clock']['after']>>()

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
