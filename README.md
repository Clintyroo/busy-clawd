# busy-clawd

A small Clawd who stands on the message box in the Claude desktop app and acts out what Claude is doing. Your colours, fonts and panels stay exactly as they are.

![Clawd thinks, sits down at a computer, runs a command, watches three helpers and celebrates](docs/response.gif)

> Fan-made. Not made, endorsed or supported by Anthropic. Clawd and the Claude logo belong to Anthropic.

## What he does

| When Claude is… | Clawd… |
|---|---|
| Starting on your message | thinks on his feet |
| Running a command | types in a terminal |
| Writing a reply | fills a page |
| Editing a file | swaps a red line of code for a green one |
| Reading or searching | follows a highlighted line down a page that scrolls on |
| Browsing the web | watches a page load |
| Thinking partway through | sits at his desk under a "…" bubble |
| Running subagents | gets a mini Clawd with a laptop for each one, up to five, and carries on with his own work. While he only waits for them, his screen has a bar for every agent |
| Writing to one of its subagents | sends that mini a paper plane, or calls it up on his screen and types it a message. The mini reads it, nods twice and carries on |
| Writing to another session, or hearing from one | meets another small Clawd on his screen, and a letter goes through the glass: it stretches like jelly, or the other one reaches out for it |
| Finished | does two small hops with a few sparks |
| Compacting the conversation | sits on a soft little laptop and presses batch after batch of lines into one, and smiles at the last |
| Unable to reach its servers | tries again and again at a signal that never gets there, until it does |
| Out of usage | switches off his screen and stands there in a nightcap with a cocoa until your next message |
| Left with a subagent that fails or is stopped | glances over as its mini taps its dead laptop, shrugs, shuts the lid and ducks away |
| Finished, with a command still running in the background | keeps a small terminal on beside him until it ends: a green tick, or a red cross if it failed |

He finishes what he is in the middle of before he moves on to the next thing, within about half a second.

He picks one of five computers at random for each response and keeps it until the response is over, even if you interrupt.

![The five computers](docs/computers.gif)

While he waits he blinks, and every 40 seconds or so does one of 24 small things. After five quiet minutes he falls asleep.

Click him or a mini to get a smile or a wave.

![All 24 idle animations](docs/idles.gif)

## Install

In the **Claude desktop app**: click **+** next to the message box, then **Plugins**, then **Add marketplace**. Enter `samyin999/busy-clawd`, then choose **Add plugin**.

At the prompt of **Claude Code in a terminal**:

```
/plugin install busy-clawd --marketplace samyin999/busy-clawd
```

From a **shell**:

```
claude plugin install busy-clawd --marketplace samyin999/busy-clawd
```

To remove him:

```
claude plugin uninstall busy-clawd
```

## Good to know

- **Desktop app only.** He appears in local sessions in the Code tab. Nothing is drawn in the terminal or on mobile, even though you can install him from a terminal.
- **He hides while Claude asks you something**, because the app hides that spot during questions and permission prompts.
- **No connection** shows from the second failed try in a row, or eight seconds after a single one. If Claude Code gives up, he stays at his desk for half a minute, as he does when you interrupt.
- **Messages** play over whatever he is doing, for about three seconds, and then his work goes on from where it was. The two ways of each kind take turns. Only a message that went through is shown, and he puts it away early if something else comes up. If several letters come at once, one is shown, and none while he is out of usage or compacting.
- **A subagent that had left** comes back up with the message it gets. If there is no room to see its mini, its face on his screen has to do.
- **Compacting** shows for `/compact`, for the compaction Claude Code does by itself, and for one a mod asks for. It doesn't show for a subagent's own, or for a summary that is only prepared in the background. With something else to do he is off the laptop within about a second; otherwise he finishes his press first.
- **The nightcap** is only for a usage window of your account that is full. A limit that Claude Code doesn't report as a full window, such as one for a single model, looks like an interruption.
- **The small terminal** also covers commands that Claude Code moves to the background itself. If nothing has been heard of a command for two hours it goes dark, and it comes back after the next response if the command does still run.
- **Narrow windows** show fewer minis beside him. In a very narrow one, up to two appear on his screen instead, while he waits for them.
- **Reduced motion** is respected: he stays still, and a message is one still picture for two seconds.
- Made and tested on Windows 11 with Claude Code 2.1.358. At 150% display scaling his pixels line up exactly with the screen's; at other scalings his edges may look slightly soft.

## Privacy

Mods run code with your permissions, so here is what this one uses:

- the names of the tools Claude calls, and whether it is thinking, writing or using a tool
- when a response starts and ends, and whether you or a finished agent started it
- the ids and status of subagents, and how each one ended
- that a request to Claude failed and is being tried again, and what kind of error ended a response
- that a message is being sent or has arrived, and whether it is for one of Claude's own subagents: only the name it is sent to, whether it got there, and the first word of the note Claude Code puts around one that arrives are looked at, never what it says
- that the conversation is being compacted, and whether that worked
- how full your account's usage windows are, only after an error that says a limit was reached
- the ids of commands running in the background, and whether each one finished, failed or was stopped. When one ends, Claude Code writes itself a note, and only the id and the status at the top of it are looked at

It doesn't read what you or Claude write, open any files or use the network, and it has no dependencies. It keeps only what he is doing now, in the session's own state.

## Working on him

```
claude --plugin-dir .          # try your copy
claude plugin validate .
claude plugin test .
```

| File | What's in it |
|---|---|
| `hooks/register.tsx` | follows the session and places him on the message box |
| `hooks/acts.ts` | which tool gets which screen |
| `hooks/motion.ts` | timing, movement and blinking |
| `hooks/scenes.ts` | the computers, screens, helpers and celebration |
| `hooks/cases.ts` | no connection, out of usage, a subagent that fails, a command left running, compacting |
| `hooks/mail.ts` | the planes, calls and letters |
| `hooks/post.ts` | when a message is played, and what cuts it short |
| `hooks/idles.ts` | the 24 idle animations |
| `hooks/pixels.ts` | colours, sizes and drawing |
| `hooks/clicks.ts` | how he and the minis answer a click |
| `hooks/clawd.tsx` | draws each frame and hears clicks |

## Licence

The code is [MIT](LICENSE). That doesn't cover the Clawd character or the Claude logo, which are Anthropic's.
