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
| Finished | does two small hops with a few sparks |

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
- **Narrow windows** show fewer minis beside him. In a very narrow one, up to two appear on his screen instead, while he waits for them.
- **Reduced motion** is respected: he stays still.
- Made and tested on Windows 11 with Claude Code 2.1.358. At 150% display scaling his pixels line up exactly with the screen's; at other scalings his edges may look slightly soft.

## Privacy

Mods run code with your permissions, so here is what this one uses:

- the names of the tools Claude calls, and whether it is thinking, writing or using a tool
- when a response starts and ends, and whether you or a finished agent started it
- the ids and status of running subagents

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
| `hooks/idles.ts` | the 24 idle animations |
| `hooks/pixels.ts` | colours, sizes and drawing |
| `hooks/clicks.ts` | how he and the minis answer a click |
| `hooks/clawd.tsx` | draws each frame and hears clicks |

## Licence

The code is [MIT](LICENSE). That doesn't cover the Clawd character or the Claude logo, which are Anthropic's.
