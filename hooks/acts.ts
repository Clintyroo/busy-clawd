import type { Act } from '../types'

/** Housekeeping that shows nothing worth acting out. */
const QUIET = /update_plan|MarkChapter|AskUserQuestion|wrap_up|^Todo|^Task(Create|Update|List|Get)$|show_pane|get_layout|dismiss_task/
const BY_KIND: readonly (readonly [RegExp, Act])[] = [
  [/^Web|Claude_Browser|chrome|browser/i, 'web'],
  [/^(Agent|Task|Workflow)$/, 'team'],
  // Over in a moment, so he is writing a message rather than waiting on anyone.
  [/^SendMessage$|start_session|send_message/, 'reply'],
  [/^(Bash|PowerShell|Monitor|KillShell|TaskStop)$|terminal/, 'command'],
  [/^(Edit|MultiEdit|Write|NotebookEdit)$|show_widget|publish_|edit_version/, 'code'],
  [/^(Read|Grep|Glob|LSP|ToolSearch|Skill)$|(read|search|list|get|find|query|fetch|view|status)/i, 'read'],
]

/** What to act out for a tool, by its name alone; `undefined` to carry on as he was. */
export const actForTool = (tool: string): Act | undefined => {
  if (QUIET.test(tool)) return undefined

  return BY_KIND.find(([pattern]) => pattern.test(tool))?.[1] ?? 'command'
}
