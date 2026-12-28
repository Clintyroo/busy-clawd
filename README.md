# busy-clawd

A small Clawd who stands on Claude Code's message box and acts out what Claude is doing, in the desktop app and in the terminal. Nothing else about Claude Code changes.

![Clawd thinks, edits code, writes a reply, works beside three helpers, sends one a paper plane and celebrates](docs/response.gif)

<sub>His real size next to the message box. The pictures further down are enlarged.</sub>

> Fan-made. Not made, endorsed or supported by Anthropic. Clawd and the Claude logo belong to Anthropic.

## Install

**In the desktop app:** click **+** next to the message box, then **Plugins**, then **Add marketplace**. Enter `samyin999/busy-clawd`, then choose **Add plugin**.

**In a terminal:** type this in Claude Code, and he turns up at once.

```
/plugin install samyin999/busy-clawd
```

**From a command line,** for both:

```
claude plugin install busy-clawd --marketplace samyin999/busy-clawd
```

**To update him**, run these two, then restart Claude:

```
claude plugin marketplace update busy-clawd
claude plugin update busy-clawd
```

**To remove him:** `claude plugin uninstall busy-clawd`. He is gone once Claude has restarted. What you picked in his wardrobe is kept, in case he comes back.

Installing and updating need [Git](https://git-scm.com).

## What he does

<table>
<tr>
<td align="center" width="33%"><img src="docs/command.gif" alt="Clawd hops from key to key on a giant keyboard in front of a terminal"><br><b>Works when Claude does</b><br>Commands, edits, reading, the web, replies and the mouse each have their own screen</td>
<td align="center" width="33%"><img src="docs/agents.gif" alt="Three mini Clawds with laptops pop up, work, hop and leave"><br><b>Has a mini for each subagent</b><br>Up to five, or as few as you like</td>
<td align="center" width="33%"><img src="docs/plane.gif" alt="A paper plane glides over two minis to the third, which reads it"><br><b>Passes messages on</b><br>Paper planes to subagents, letters to other sessions</td>
</tr>
<tr>
<td align="center"><img src="docs/compact.gif" alt="Clawd hops on a soft laptop and squashes lines of text into one"><br><b>Squashes the conversation</b><br>When it is compacted</td>
<td align="center"><img src="docs/idle.gif" alt="A butterfly visits Clawd"><br><b>Keeps himself busy</b><br>27 small things to do while he waits, and then a nap</td>
<td align="center"><img src="docs/click.gif" alt="Clawd is clicked, smiles and waves"><br><b>Says hello</b><br>Click him or a mini</td>
</tr>
</table>

**[See everything he does, and what sets it off](https://samyin999.github.io/busy-clawd/)**

He also shows when a command or a monitor is still running, when a loop or a reminder is waiting, when there is no connection, when a subagent fails and when Claude's safeguards stop an answer. Out of usage, he falls asleep on his keyboard or has a cocoa in his nightcap, and a small clock shows when there is usage again and wakes him.

<details>
<summary><b>See all his screens</b></summary>
<br>

<table>
<tr>
<td align="center" width="33%"><img src="docs/thinking.gif" alt="Clawd stands under a thought bubble"><br><b>Your message arrives</b><br>He thinks on his feet</td>
<td align="center" width="33%"><img src="docs/command.gif" alt="Clawd hops from key to key on a giant keyboard in front of a terminal"><br><b>Running a command</b><br>A terminal</td>
<td align="center" width="33%"><img src="docs/edit.gif" alt="A red line of code is swapped for a green one"><br><b>Editing a file</b><br>Red line out, green line in</td>
</tr>
<tr>
<td align="center"><img src="docs/read.gif" alt="A highlighted line moves down a page"><br><b>Reading or searching</b><br>A highlighted line</td>
<td align="center"><img src="docs/web.gif" alt="A web page loads and scrolls"><br><b>Browsing the web</b><br>Pages loading</td>
<td align="center"><img src="docs/thinking-again.gif" alt="Clawd sits at his desk under a thought bubble"><br><b>Thinking partway through</b><br>His work waits on the screen</td>
</tr>
<tr>
<td align="center"><img src="docs/reply.gif" alt="Clawd types behind a laptop and a page fills with lines"><br><b>Writing a reply</b><br>A page filling up</td>
<td align="center"><img src="docs/compact.gif" alt="Clawd hops on a soft laptop and squashes lines of text into one"><br><b>Compacting the conversation</b><br>Batch after batch, squashed flat</td>
<td align="center"><img src="docs/done.gif" alt="Clawd leaves his desk, hops twice with a few sparks and smiles"><br><b>Finished</b><br>Two small hops</td>
</tr>
<tr>
<td align="center"><img src="docs/mouse.gif" alt="Clawd pokes at boxes on the screen with a large mouse pointer, then moves a mouse, then sits at a small desktop"><br><b>Using your mouse and keyboard</b><br>One of three ways for each answer</td>
<td align="center"><img src="docs/phone.gif" alt="A phone comes up beside Clawd, and a bubble hops out of it and becomes his thought"><br><b>A message from your phone</b><br>Straight into his head</td>
<td align="center"><img src="docs/note.gif" alt="Clawd takes a yellow note off his forehead, reads it, sticks it back on and sits down to think"><br><b>A loop or a reminder is waiting</b><br>A note, until it goes off</td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><img src="docs/agents.gif" alt="Three mini Clawds with laptops pop up, work, hop and leave"><br><b>Running subagents</b><br>A mini for each one, up to five</td>
<td align="center" width="50%"><img src="docs/failed.gif" alt="A mini's laptop shows a red cross, it shrugs and ducks away"><br><b>A subagent fails</b><br>Its laptop gives out. If you stopped it, the screen just goes dark</td>
</tr>
<tr>
<td align="center" colspan="2"><img src="docs/swarm.gif" alt="A number on Clawd's screen counts up while more and more dots swarm around it, until they rush into it and the screen turns green"><br><b>A workflow with more than five subagents</b><br>His screen counts how many are done, and the swarm grows with it</td>
</tr>
<tr>
<td align="center"><img src="docs/plane.gif" alt="A paper plane glides over two minis to the third, which reads it"><br><b>Messaging a subagent</b><br>A paper plane…</td>
<td align="center"><img src="docs/screens.gif" alt="A mini's face appears on Clawd's screen, and his on the mini's laptop"><br><b>Messaging a subagent</b><br>…or a call, taking turns</td>
</tr>
<tr>
<td align="center"><img src="docs/letter-out.gif" alt="Another small Clawd appears on the screen, takes a letter through the glass and reads it"><br><b>Messaging another session</b><br>He hands over a letter and waits while it is read</td>
<td align="center"><img src="docs/letter-in.gif" alt="A letter comes out through the screen, Clawd reads it, and the other one grins"><br><b>Hearing from another session</b><br>He reads it for as long as Claude does</td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><img src="docs/background.gif" alt="Clawd hums beside a small terminal, which ends with a green tick"><br><b>A command still running</b><br>A small terminal stays on</td>
<td align="center" width="50%"><img src="docs/monitor.gif" alt="Beside Clawd stands a monitor in which a tiny Clawd types on a laptop, hops, and ends beside a green tick"><br><b>A monitor still running</b><br>A tiny Clawd keeps watch, and hops when there is news</td>
</tr>
<tr>
<td align="center"><img src="docs/offline.gif" alt="A signal on the screen never gets through"><br><b>No connection</b><br>He keeps trying</td>
<td align="center"><img src="docs/usage.gif" alt="Clawd is asleep with his face on the keyboard, which fills the screen with the letter z, beside a small clock"><br><b>Out of usage</b><br>Asleep on his keyboard, until the clock rings</td>
</tr>
</table>

<table>
<tr>
<td align="center" width="33%"><img src="docs/idle.gif" alt="A butterfly visits Clawd"><br><b>Waiting for you</b><br>One of 27 small idles, every minute or so</td>
<td align="center" width="33%"><img src="docs/asleep.gif" alt="Clawd sleeps standing up"><br><b>Five quiet minutes</b><br>He falls asleep</td>
<td align="center" width="33%"><img src="docs/click.gif" alt="Clawd is clicked, smiles and waves"><br><b>You click him</b><br>A smile and a wave. The minis do it too</td>
</tr>
</table>

</details>

<details>
<summary><b>See his idles, and how he turns up</b></summary>
<br>

![25 of his idles, each with its name](docs/idles.gif)

![Clawd puts on a fedora, one white glove and shiny shoes, moonwalks away and back, and strikes a pose](docs/moonwalk.gif)

![Clawd trips over nothing, falls flat on his face, gets up, looks round to see who saw, and whistles his way home](docs/trip.gif)

![All nine arrivals, each with its name](docs/arrivals.gif)

</details>

## The wardrobe

![Clawd and his five minis change from gentlemen into pirates, doctors, wizards, elves and bees](docs/wardrobe.gif)

**Right-click him, or type `/clawd`.** His wardrobe has three tabs, and a search that goes through all of them. Under **Cosmetics** there are 22 teams, in two packs called Basic and Extra, that dress all six of them at once, and nearly 150 hats, clothes and accessories to mix yourself, for him or for any mini.

- **Favourites** keep the looks you like.
- **Schedule** dresses them by the clock or the calendar: pyjamas in the evening, New Year at New Year. Afterwards they change back.
- **Costumes by folder and session**, once ticked, lets a project or a single session have a costume of its own. Each keeps its own even while it isn't in use. Only one of the two is ever ticked, and ticking this session changes nothing for the others in the folder.

Until you pick something, he wears a Santa hat from 1 to 30 December.

**Under Animations** you tick what he may do: how he turns up, his computers, his silly thinks, what he does while he waits and more. Each one plays there from beginning to end, so you can see what it is. **Only this one** makes it the one he does every time.

**Under Settings** you set how large he is in the app, how many minis may stand beside him, how often he finds something to do or gets silly, which answers he celebrates, when he falls asleep, how long he stays at his desk after you stop Claude, and how long each screen stays up at least. **Back to normal** undoes all of it.

### Make your own

Tell Claude what you'd like:

> make busy-clawd a costume of a beekeeper

> make busy-clawd an animation in which he flies a kite

A few seconds later it is in his wardrobe, without a restart. A costume fits him and the minis, and an animation takes its turn with his own.

- **Each one is a file,** in `busy-clawd/costumes` or `busy-clawd/animations` in Claude Code's settings folder, which is `~/.claude`. The wardrobe says where that is on your computer. Updates never touch it.
- **A whole team** is a file as well: "make busy-clawd a team of a baker and two muffins". It is under Teams, and can be scheduled like the others.
- **A folder in `costumes` is a pack,** and goes by the folder's name in the wardrobe, next to his own two, **Basic** and **Extra**. Files that are in no folder are under **Yours**.
- **To give one to a friend,** send the file, or the folder for a whole pack. It goes into the same place there.
- **A file can only draw.** It holds letters, colors and numbers, never code. If something is wrong with one, it is left out and the wardrobe says why. Everything else is still there.
- **Claude Code asks you** before it writes there, as it does for anything in that folder.

### Experimental

Five small touches are being tried out. They are off until you tick them: right-click him, pick **Animations**, and they are at the very end.

| Tick | What he does then |
|---|---|
| **A pile grows as the conversation fills up** | From 60% on, one page at a time. It is full when Claude Code compacts the conversation, and that squashes it |
| **Your page comes up if you write while he works** | He looks at it and nods. It goes down again, or onto the pile. Also for what you write on your phone |
| **A red line if a command fails** | On his screen, and he winces. Only for commands, not for a search that finds nothing |
| **A padlock if you are signed out** | On his screen, also if the key is wrong. It springs open when it works again |
| **A blueprint while Claude plans** | In plan mode a small house is drawn on his screen, line by line |

They may still change, or go again. If you try them, [say what you think](https://github.com/samyin999/busy-clawd/issues).

## In the terminal

![In a terminal, Clawd thinks, runs a command, edits code beside a mini, sends it a paper plane, writes a reply and celebrates](docs/terminal.gif)

He does the same things there at half his size, made of nothing but text, with room for one mini.

- **He needs the fullscreen layout,** because the classic one has no spot for a mod beside the message box, **and a window at least 15 rows high.** If you don't see him, type `/tui fullscreen`, or make it taller.
- **In the way?** `/clawd off` sends him away from a terminal's fullscreen layout, and `/clawd on` has him back. It's also in his wardrobe, under **Settings**.
- **In the classic layout he is an experiment.** Type `/clawd on`, and he stands above the message box while Claude works, in windows at least 24 rows high. Now and then a piece of him may stay behind in the scrollback. `/clawd off` turns him off again.
- **He looks odd?** Type `/clawd`, pick **Settings** and change **Look in the terminal**: **Blocks** is finer, and **Quarters** works with nearly every font.
- **It's new.** He was tested on Windows. If something is off in your terminal, please [open an issue](https://github.com/samyin999/busy-clawd/issues) and say which one you use.

## Good to know

| Where | Is he there? |
|---|---|
| Desktop app, Code tab | Yes, in sessions on your computer. Not in SSH or WSL sessions |
| Terminal, also the one inside VS Code | Yes, in the fullscreen layout. In the classic one if you turn him on |
| VS Code's chat panel, Cowork, claude.ai, phones | No, mods can't draw him there |

- **He needs Claude Code 2.1.334 or newer.** Before 2.1.337 his wardrobe is a plain list.
- **He hides while Claude asks you something,** and while the app has a session paused. He is back with your next message.
- **Narrow windows** show fewer minis. If **animations are turned off** on your computer he holds still, unless you set **Movement** to **Always** in his wardrobe, under Settings.

## Privacy

He sees **what kind** of thing Claude is doing, never what you or Claude write. The only files he opens are the costumes and animations you made yourself. He uses no network and has no dependencies. Between sessions he only keeps what you chose in his wardrobe, and what he did last, so that he doesn't repeat himself.

<details>
<summary><b>Exactly what he uses</b></summary>

Mods run code with your permissions, so here is the whole list:

- which version of Claude Code this is, for the pictures in his wardrobe
- the names of the tools Claude calls, and whether it is thinking, writing or using a tool. He follows only a few of them from start to finish: commands, monitors, subagents and messages to other sessions. The rest never pass through him, so they work exactly as they do without him
- when a response starts and ends, what started it (you, here or from somewhere else such as your phone, a finished agent, news from something Claude watches, or a loop or reminder), and whether it was answered, refused or cut short, also by a no to a permission
- whether Claude Code is waiting for you to answer something, never what
- the ids and status of subagents, which of them started which, which workflow they belong to if any, and how each one ended
- that a request to Claude failed and is being tried again, and what kind of error ended a response
- that a message is being sent or has arrived, and whether it is for one of Claude's own subagents: only the name it is sent to, whether it got there, and the first word of the note Claude Code puts around one that arrives are looked at, never what it says
- that the conversation is being compacted, and whether that worked, or that another one takes its place, such as after `/clear`
- how full your account's usage windows are and when they start over: after an error that says a limit was reached, and while he waits, when that time comes, after `/clear`, a reload or a message you stopped. Until then he follows your computer's clock, and whether it counts to 12 or 24
- that the app lost his drawing, so that he can come back
- what you picked in the wardrobe. He saves the names of those things, how large he is, how many minis there may be, whether he always moves, how often and for how long he does things, what he is made of in a terminal, whether he is there in its fullscreen layout and comes to its classic one, which animations you ticked or unticked, and which way he last turned up and last waited for usage, and looks up nothing else. While he is on the screen he looks that up again every two seconds, as you may have changed it in another session
- which folder and which session this is, but only once you tick **Costumes by folder and session**: the folder's path (its repository's, if it is in one) and the session's id. He saves them with what you picked for them, on this computer only
- what you scheduled there: the names of those things, their times, and what you skipped or changed by hand since. Only then does he follow your computer's clock. Until you pick something he also looks at the date, for his Santa hat
- the ids of commands, monitors and workflows running in the background, how long a monitor may go on at most, and whether each one finished, failed or was stopped. When something there ends or has news, Claude Code writes itself a note, and only the id and the status at the top of it are looked at
- the costumes and animations you made yourself: which files are in their two folders, and what is in them. He looks at the list again with every message, every two seconds while he is on the screen, and when you open the wardrobe, and only opens a file again if it has changed. To find the folder he looks at where your home folder and Claude Code's settings are (`CLAUDE_CONFIG_DIR`, `USERPROFILE` and `HOME`)
- when Claude writes or changes one of those files, and no other: he tells Claude what is wrong with it or how it looks, and puts a picture of it in `pictures` beside them. **Copy path** in the wardrobe makes the folder, with a short text on how to make one
- how many loops and reminders are waiting when a response ends, and which of them come again. What they say comes along with that, and is never looked at
- in a terminal: the working word beside Claude Code's spinner, such as `Noodling`, the name your terminal gives itself (`TERM`, `TERM_PROGRAM` and `VTE_VERSION`), whether colors are turned off there (`NO_COLOR` and `FORCE_COLOR`), where there is something above the message box, but never what it says, and, when you type `/clawd`, whether screen reader mode is on
- in a terminal: whether `on` or `off` comes after `/clawd`
- in a terminal's classic layout: how large the window is, and that `/exit`, `/quit` or `/tui` is about to run, so that he is off the screen first. If you turned him on there, also whether screen reader mode or a survey is on, and which other mods have something above the message box
- only if you ticked it under **Experimental**, and not before:
  - for the pile: how many tokens the conversation has, and at how many Claude Code compacts it. That comes in a list of what takes up how much of it, of which he looks at nothing else
  - for your page: whether it was you, here or from your phone, who wrote something while Claude works, never what
  - for the red line: whether a command failed, by the first words of its answer, such as `Exit code 1`
  - for the padlock: whether the error that ended a response means that you aren't let in
  - for the blueprint: whether Claude is in plan mode

</details>

<details>
<summary><b>Working on him</b></summary>

```
claude --plugin-dir .                 # try your copy
claude plugin validate --strict .     # does he load, and is every type right
claude plugin test .                  # all his tests, in a few minutes
```

- **Your copy** goes before one you have installed, and has a wardrobe of its own.
- **`--strict` matters:** without it a wrong type is only a warning, and he passes all the same.
- **GitHub runs both** on Windows, Mac and Linux for every pull request. On a slow or busy computer some tests fail only because he was drawn too late. `node .github/test.mjs` gives those another go by themselves, and so does GitHub.
- **New tests** take `test` from `hooks/patient.ts`, which gives them time on slow computers too.

| File | What's in it |
|---|---|
| `hooks/mind.ts` | what he knows, what he makes of whatever happens, and which of it wins: **start here** |
| `hooks/news.ts` | everything that can happen, in his own words |
| `hooks/register.tsx` | hears it from Claude Code, and only puts it like that |
| `hooks/head.ts` | where the mind is: takes in the news, tells him, sets the clock |
| `hooks/lookups.ts` | what nobody says and he has to look up: his agents, usage, and how full the conversation is |
| `hooks/spots.tsx` | where he stands, and what his drawing is given |
| `hooks/swarm.ts` | a large workflow on his screen: the number, and the dots round it |
| `hooks/team.ts` | his agents: who is there, where each sits, how each ends |
| `hooks/line.ts` | whether he gets through to Claude |
| `hooks/aside.ts` | what is left running beside him |
| `hooks/note.ts` | the note on his forehead, while a loop or a reminder is waiting |
| `hooks/phone.ts` | a message that you send from your phone |
| `hooks/mouse.ts` | the three ways he uses the mouse and the keyboard, at each of his computers |
| `hooks/clock.ts` | what he waits for, by name |
| `hooks/acts.ts` | which tool gets which screen |
| `hooks/motion.ts` | timing, movement and blinking |
| `hooks/scenes.ts` | the computers, screens, helpers and celebration |
| `hooks/cases.ts` | no connection, the shield, out of usage, a subagent that fails, a command or a monitor left running, compacting |
| `hooks/mail.ts` | the planes, calls and letters |
| `hooks/post.ts` | when a message is played, and what cuts it short |
| `hooks/idles.ts` | the 27 idles |
| `hooks/thoughts.ts` | his thought bubble, and the six silly things he does with it |
| `hooks/arrivals.ts` | the nine ways he turns up |
| `hooks/entrance.ts` | which of them it is, and that it is only once |
| `hooks/falls.ts` | what he does when the app takes his drawing away |
| `hooks/pixels.ts` | colours, sizes and drawing |
| `hooks/clicks.ts` | how he and the minis answer a click |
| `hooks/wardrobe.ts` | everything there is to wear, and how it goes on him |
| `hooks/costumes.ts` | the hats, clothes and accessories themselves |
| `hooks/crews.ts` | who wears what in each team |
| `hooks/packs.ts` | which pack each of those is in: Basic, Extra, or a folder of your own |
| `hooks/minis.ts` | how it all looks on a mini |
| `hooks/tiny.ts` | the tiny ones: agents of an agent |
| `hooks/keeper.ts` | the one way that anything picked is kept: here, in other sessions, and until the store can take it |
| `hooks/closet.ts` | what everyone has on, and the favourites |
| `hooks/company.ts` | how many minis he may have beside him |
| `hooks/dials.ts` | his size, how often he does things and for how long: the steps there are to each |
| `hooks/dialled.ts` | which of them were picked |
| `hooks/settings.ts` | the list of everything there is to set |
| `hooks/controls.tsx` | the Settings side of the window |
| `hooks/places.ts` | costumes for one folder or one session, and which of them counts |
| `hooks/scopes.tsx` | the panel for that |
| `hooks/window.tsx` | the wardrobe's window |
| `hooks/search.ts` | finds what you type in it |
| `hooks/planner.tsx` | its Schedule tab |
| `hooks/schedule.ts` | the rules about time: what they wear when |
| `hooks/timetable.ts` | the schedule and its clock |
| `hooks/own.ts` | what people made themselves: where the folder is, what is in it, and what Claude is told as it writes one |
| `hooks/format.ts`, `json.ts` | what may be in such a file, and the sentence that says what is wrong with it |
| `hooks/tailor.ts` | makes something to wear of a costume in a file |
| `hooks/teams.ts` | puts a team in a file together |
| `hooks/puppet.ts` | plays an animation in a file |
| `hooks/parcel.ts` | how that gets to his drawing |
| `hooks/proof.ts` | the drawing and the picture that Claude gets of it |
| `hooks/stall.tsx` | what the window says about it |
| `skills/make/SKILL.md` | how Claude makes one |
| `hooks/repertoire.ts` | lists of what he can do, their ticks, and whose turn it is |
| `hooks/choices.ts` | what was ticked |
| `hooks/playbill.tsx` | the Animations side of the window |
| `hooks/reels.ts` | what each animation shows there, from beginning to end, and the order of the kinds |
| `hooks/film.ts` | makes one picture of that, which plays by itself |
| `hooks/trials.ts` | what is being tried out: its ticks and its drawings |
| `hooks/trying.ts` | when each of those comes and goes |
| `hooks/movement.ts` | whether he moves even if animations are turned off |
| `hooks/lookout.tsx` | noticing what was changed in another session |
| `hooks/fullscreen.ts` | whether he is in a terminal's fullscreen layout |
| `hooks/style.ts` | what he is made of in a terminal |
| `hooks/spent.ts`, `nap.ts`, `bar.ts`, `usage.ts` | out of usage: the three things he does, the clock, and waking up |
| `hooks/clawd.tsx` | draws each frame and hears clicks |
| `hooks/cells.ts` | turns a frame into characters for the terminal |
| `hooks/terminal.ts` | which look goes with which terminal |
| `hooks/perch.ts` | what he stands on there |
| `hooks/classic.ts` | when he comes to its classic layout, and when he is gone |

**Adding an animation:** every kind of moment is a list, and each animation is one entry in it: its `id`, its `name`, how long it lasts and how it is drawn. Add an entry and it takes its turn, and has its tick and picture in the window.

| Kind | List |
|---|---|
| turning up | `ARRIVE` in `arrivals.ts` |
| computers, celebrations | `COMPUTER`, `CHEER` in `scenes.ts` |
| mouse and keyboard | `MOUSE` in `mouse.ts` |
| a large workflow | `SWARM` in `swarm.ts` |
| silly thinks | `SILLIES` in `thoughts.ts` |
| messages, letters | `MESSAGE`, `LETTER` in `mail.ts` |
| out of usage | `SPENT` in `spent.ts` |
| idles | `IDLES` in `idles.ts` |

Never change or reuse an `id`: people's choices are kept by it. `share` makes one rarer, `isExtra` has it wait to be ticked, and `still` is the moment at which its picture in the wardrobe stands still for whoever has animations turned off. New ones go last. A whole new kind also takes a line in `SHELVES` in `reels.ts`, which says from when to when its pictures play. One for out of usage is a scene of its own, so it also needs its place in `sceneOf` in `motion.ts`, in `scenes.ts` and in `RESTING` and `RESTS` in `reels.ts`.

To see yours, open his wardrobe in your copy, pick **Animations** and choose **Only this one** beside it. He does an idle every minute or so, or every 20 seconds if you pick that under **Settings**.

Each kind has its own rules, and the tests hold yours to them. An idle, for one, begins and ends with him just standing there, never jumps, and takes 11 seconds at most. An `id` is small letters only. This readme says how many idles there are, so change that as well.

**Trying something out first:** add it to `TRIALS` in `trials.ts`, and it has a tick under Experimental and is off. Ask `isTried` in `choices.ts` before you look at anything for it, and `isTrying` before you draw it, as somebody may untick it at any time. `trying.test.tsx` holds that without the tick nothing is looked at and he is drawn as before.

**Adding a state:** something new that he notices, such as how much usage is left. In this order: say what happens in `news.ts`, hear it in `register.tsx`, and in `mind.ts` say what he makes of it (`takesIn`) and what he is told (`doingOf`, and `Doing` in `types/index.d.ts`). If it takes the place of what Claude is doing, it also gets a name in `Act`, in `types/index.d.ts`, and a line in `FIRST`. `validate` then asks for a line in `TELLS` in `head.ts`.

Something that only happens once, such as news from a monitor, is a line in `COUNTED` in `mind.ts` instead: he is told how often it was so far, and `hear` in `motion.ts` sees that there is one more. And a screen of its own for some of Claude's tools takes no news at all: a name in `OwnWork`, in `types/index.d.ts`, the tools in `acts.ts`, how it looks in `SCREENS` and where it can stop in `RESTS`, both in `scenes.ts`.

Last comes how it looks, which nothing asks for. In `motion.ts`, `live.doing` is all that he was told: hand on what his drawing needs in `betweenOf`, and in `stillOf` for when he holds still. Then draw it in `frame` in `scenes.ts`. A new `Act` has him stand there, unless `seatOf` in `motion.ts` puts him at his desk.

Add your news to `anything` in `mind.test.tsx` as well, which tries all of it in any order. If he looks at anything new for it, add that to "Exactly what he uses" above.

```ts
// news.ts
| { is: 'runsLow'; percent: number }
// register.tsx
on('session.measure', ($, e, next) => {
  const usage = e.rateLimits.find(({ kind }) => kind === 'five_hour')
  if (usage !== undefined) report($, { is: 'runsLow', percent: usage.percentUsed })

  return next(e)
})
// mind.ts, with `used?: number` in `Mind` and in `Doing`: first in `takesIn`, then in `doingOf`
case 'runsLow':
  return news.percent === mind.used ? mind : { ...mind, used: news.percent }
...(mind.used !== undefined && { used: mind.used }),
// head.ts, in `TELLS`
runsLow: 'told',
// motion.ts, in `betweenOf`, with `used?: number | undefined` in `Between` in scenes.ts
used: live.doing.used,
// scenes.ts, after `sew()` in `frame`: a candle on his other side, which burns down
if (scene === 'idle' && between.used !== undefined) r(46, 48 - (100 - between.used) / 5, 4, (100 - between.used) / 5, PAPER)
```

</details>

## Thanks

The terminal version began as [azidancorp's fork](https://github.com/azidancorp/busy-clawd), and the moonwalk and the trip are from [sgvirtzman-ux's](https://github.com/sgvirtzman-ux/busy-clawd).

The code is [MIT](LICENSE). That doesn't cover the Clawd character or the Claude logo, which are Anthropic's.
