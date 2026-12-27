import type { How } from './aside'

/** What can happen, in his own words and never in Claude Code's. */
export type News =
  /** Something that was left running has ended, or nothing was heard of any of a kind for so long that it is as good as over. */
  | { is: 'over'; id: string; how: How }
  | { is: 'forgotten'; kind: string }
