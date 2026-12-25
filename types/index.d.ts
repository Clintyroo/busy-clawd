/** The kinds of work his screen can show. */
export type ScreenAct = 'command' | 'reply' | 'code' | 'read' | 'web' | 'team'
/** What Clawd is acting out. He ponders on his feet before the work starts, and thinks at his computer after that.
 * Interrupted there, he pauses where he is. */
export type Act = 'idle' | 'ponder' | 'think' | 'pause' | 'done' | ScreenAct
/**
 * What he is doing, the last work he did (which is what he thinks over), which of the five computers he has for this
 * response, and a number for each agent now working for him, oldest first. `born` counts every agent so far, so no
 * two ever share a number.
 */
export type Doing = { act: Act; task: ScreenAct | null; computer: number; helpers: readonly number[]; born: number }

declare module 'claude-code' {
  interface PluginState {
    'quiet-clawd': { crew: Doing }
  }
}
