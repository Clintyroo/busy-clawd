/** The kinds of work he does himself. */
export type OwnWork = 'command' | 'reply' | 'code' | 'read' | 'web'
/** What his screen can show: his own work, or how his agents are getting on while he has none. */
export type ScreenAct = OwnWork | 'team'
/** What Clawd is acting out. He ponders on his feet before the work starts, and thinks at his computer after that.
 * Interrupted there, he pauses where he is. */
export type Act = 'idle' | 'ponder' | 'think' | 'pause' | 'done' | ScreenAct
/**
 * What he is doing, the last work he did himself (which is what he thinks over), which of the five computers he has
 * for this response, and a number for each agent now working for him, oldest first. `born` counts every agent so far,
 * so no two ever share a number.
 */
export type Doing = { act: Act; task: OwnWork | null; computer: number; helpers: readonly number[]; born: number }

declare module 'claude-code' {
  interface PluginState {
    'busy-clawd': { crew: Doing }
  }
}
