import type { How } from './aside'

/** What can happen, in his own words and never in Claude Code's. */
export type News =
  /** Nothing has arrived for so long that he can't get through, or nothing was reported as failed, so something has. */
  | { is: 'stuck' }
  | { is: 'through' }
  /** The mini of an agent without work has left. */
  | { is: 'left'; number: number }
  /** Something that was left running has ended, or nothing was heard of any of a kind for so long that it is as good as over. */
  | { is: 'over'; id: string; how: How }
  | { is: 'forgotten'; kind: string }
