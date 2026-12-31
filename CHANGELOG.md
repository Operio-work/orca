# Changelog

All notable changes to ORCA. Versions follow [Semantic Versioning](https://semver.org).
The installer pins one panel release and one herdr release together; `operio-orca update` moves both.

## [Unreleased]

### Changed
- **Phone map:** one agent card per row under 600px wide, so names and avatars read in full.

## [0.13.2] - 2026-12-31

### Changed
- **Agent page side panel.** Chat, Team, History and Settings sit in a column beside the conversation on desktop (over
  it on phones); the agent's chat shows there instead of covering the page. Team folds the add-a-link form behind one
  button; Settings is one row per setting with the danger buttons last.
- **Reader text size.** A− / A+ next to Reader / Terminal; remembered per browser.
- **Simple view** (was Client view) also hides Show and Zoom.
- **Bigger avatars** on map cards, the agent page and automations.

## [0.13.1] - 2026-12-29

### Changed
- **A clearer ⋯ menu.** Grouped into Go to, Display, Notifications and Admin, with the current value or an on/off
  switch on the right of each row. Journal moved in from the header; a dot on ⋯ shows when days wait for review.
  Arrow keys move through it; on phones it opens as a sheet from the bottom.
- **Tidier styles.** `style.css` is split into ordered files in `public/css/`, without duplicate or dead rules. Nothing
  looks different.
- **Routines, easier to use.** Drafts waiting for you sit on top with their text and Approve / Reject. Each routine
  is one short row (on/off switch, schedule in words, next run, last result); click it for Run now, the schedule,
  its runs and, under Advanced, the agent, folder and prompt. Filter All / On / Off and search.

### Added
- **Clean-up for routine runs.** Archive or delete a finished run (and its file), archive all finished runs at once,
  and delete a routine (its folder moves to `routines-archive`). Every hour, finished runs older than 30 days are
  archived and archived ones older than 180 days removed; the run log moves past months into
  `logs/routines-YYYY-MM.jsonl` and keeps 6 months.

## [0.13.0] - 2026-12-28

### Added
- **n8n workflows on the board.** Admin → Automations connects an n8n instance (address, API key, tag). Every
  workflow with the tag (default `orca`) gets a card under the Map: running, waiting for you (a Wait or approval
  step), failed (with the failing step and its message), or off. Waiting and failed cards count in the tab title
  and show in Ctrl+K. *Mark as seen* quiets a failure until the next one; admins get *Open*. Turned-off ones show red. Read only:
  ORCA never runs or changes a workflow. The key stays in `automations.json` (mode 600) and is only sent to that n8n.
- **Routines in the same box.** Every routine gets a card next to the n8n ones: running, draft ready to approve,
  failed, last run OK, or turned off (red). *Open* takes you to Routines, where you approve or reject the draft.

## [0.12.2] - 2026-12-27

### Added
- **Find anything with Ctrl+K.** Ctrl+K (⌘K on Mac), `/`, or the search button opens one box that finds agents
  (the ones needing you first), spaces and actions: switch views, fold or unfold every space, filter by state,
  client view, sound, theme, language. Arrow keys move, Enter opens, Esc closes.
- **Needs-you count in the tab title.** The browser tab reads "(2) ORCA" while two agents wait for you; an
  installed app shows the same number on its icon.

### Changed
- **Lighter polling.** `/api/agents` sends an ETag; when nothing changed it answers 304 and the page skips the redraw.
- **Notices at the top.** Toasts sit top-centre, newest first.

## [0.12.1] - 2026-12-27

### Changed
- **Spaces on the map fold up.** A chevron by each space's name folds it to one line with a small face per agent
  (red ring = needs you; tap a face to open that agent). Each browser remembers what you folded.
- **Bigger faces on agent cards.** The avatar leads the card: on top of tall cards, beside the text on wide ones.
  Cards are a little taller.
- **Simpler cards in client view.** Only the face, the name and the state; task titles, context size, job counts,
  tags, claims, shell tiles and rename are hidden.

## [0.12.0] - 2026-12-26

### Added
- **Orbi avatars.** Agents get Orbi, a small robot with a glowing face, in six jobs (dev, writer, ops, research,
  sales, reception). Its face and ring show the agent's state: idle, working, blocked, done, talking or unknown.
  Admin → Avatars chooses the set for the whole panel; agent, name and saved-agent looks still apply.
- **Extra avatar sets.** `operio-orca avatars add` installs a set from JSON on stdin (checked: names, looks, poses,
  WebP bytes, size caps; replaced in one step), `avatars remove ID` and `avatars list`. Sets live in
  `<config>/avatars/<id>/` and show up without a restart. See `docs/avatars.md`.

### Notes
- The Orbi pictures are brand assets under `public/avatars/LICENSE-ART.md` (use inside ORCA only); the code stays MIT.

## [0.11.10] - 2026-12-11

### Changed
- **Agent card: Team, History and Settings tabs.** The ⋯ panel was one long list; it is now three tabs with counts,
  and the last one used is remembered. **Team** shows waiting hand-offs first, then the agents it works with as rows
  with their live status (tap one to open it), and a sentence-style form ("reservations · Feeds · menu-post · Link")
  that says in plain words what the link will do. **History** is grouped by day. **Settings** holds details, tags,
  model, sleep, saved names (was "Crew", hidden when empty) and Move, with Clear name and End agent set apart.
  A waiting hand-off opens the Team tab by itself.

### Fixed
- With ⋯ open, the conversation no longer shrinks to nothing and spills over the answer buttons. On a phone the
  open panel takes the conversation's place.

## [0.11.9] - 2026-12-11

### Added
- **Client view.** What the business sees: agents by their names and roles, their conversation and what needs a
  decision, without the agent kind, model, token counts, folders, the terminal or API keys. Steps are counted
  ("3 steps · 1 failed") instead of named. Hosted panels always show it to the business's people; Operio staff
  and the free panel can switch it on from More → Client view to see exactly what a client sees.

## [0.11.8] - 2026-12-11

### Added
- **Codex agents now read from their own log.** The Reader shows your messages, the agent's replies and a one-line
  summary of each command or file change exactly as Codex recorded them, instead of re-reading the screen. Failed
  commands are marked, and compaction shows as a note. If the log can't be matched to the pane for sure, the screen
  Reader is used as before. Permission questions still come from the screen.
- **Gemini and Hermes agents read from their own records too.** Gemini from its session files, Hermes from its
  session database: your messages, the replies, a one-line summary of each tool call, failed calls marked and
  compaction as a note. Thoughts and tool output are not shown. If the session can't be matched to the pane for
  sure, the screen Reader is used as before.
- The Reader now follows a Codex, Gemini or Hermes agent to its new session when you start one in the same pane
  (for example with `/new`).
- **A clearer Reader.** The header names the agent (Claude, Codex, Gemini, OpenCode, Ollama, Hermes, agy) and its
  model, and shows how full its context is: a thin bar with the percentage when the window is known, otherwise just
  the number of tokens. While an agent is working and has not answered yet, a quiet "Thinking…" line shows at the
  bottom. A failed step is marked in red with what it was, and long runs of steps stay folded.
- Codex, Gemini and Antigravity screens read better when the Reader has to use the screen: footers, empty prompts,
  tool boxes and status lines are left out, and replies and your messages are told apart.

### Changed
- The Reader only redraws what changed on each refresh, so long conversations stay smooth.
- Each agent kind now has its own Reader module behind one interface, with tests for every kind. Claude and
  OpenCode look the same as before.

## [0.11.7] - 2026-12-09

### Added
- **Five more skills:** Reminder sequence (confirmations, reminders and come-back messages from a dated list,
  with opt-outs and a sent log), Booking desk (your booking policy, real availability only, a person approves),
  Intake form (only the required details, missing ones marked), Quote builder (prices only from your list,
  totals checked by a script) and Safe handoff (what only a person may answer, with urgent messages first).
  All draft only.

### Changed
- **New panel background:** a quiet circuit-board pattern in the Operio colours, in dark and light themes. Its
  orange points pulse slowly; the pulse stops when the device asks for reduced motion.

## [0.11.6] - 2026-11-29

### Added
- **`operio-orca add artifacts`.** Installs ORCA Artifacts (pages and dashboards your agents publish, approved
  by a person) next to ORCA: a pinned release checked by sha256, a service on 127.0.0.1:7173, a library in
  `~/orca-artifacts`, and ORCA linked to it so agents publish there and the Artifacts button signs you in.
  `operio-orca remove artifacts` takes it away and keeps the library; the uninstaller removes its service.

### Fixed
- On phones, the Sleep and Compact buttons no longer cover agent names on the Map. They are in the agent's
  panel instead, which now has **Compact now** too.

## [0.11.5] - 2026-11-29

### Added
- **Context meter and compaction controls.** Claude agent cards show current context and offer
  “Compact now”. Admin → Context can enable idle auto-compact and set its token threshold and
  idle time; it is off by default and keeps the ten most recent compactions.
- **Task phase triggers for context compaction.** Admin → Context can enable compaction after a
  new commit, completed todos, tests recovered after a failure, or an ORCA phase marker. Each
  trigger is off by default; event compaction requires 80k context tokens and observes a fixed
  10-minute cooldown.

## [0.11.4] - 2026-11-29

### Fixed
- The counts bar no longer shows on top of an open agent, on computers and phones. "Finished"
  notices still appear above the open agent.

## [0.11.3] - 2026-11-27

### Changed
- **A larger Map on phones.** Agents show as two big cards per row with readable names and status,
  anyone who needs you comes first in each team, and nothing scrolls sideways.
- **Admin sections scroll properly.** Saved agents, Accounts, Tools, Skills and Knowledge scroll as one
  area down to the last item, on laptops and phones.
- **Admin keeps your edits safe.** Leaving a section with unsaved changes (back, close, Esc or another
  section) asks before discarding them; People & access keeps Save in reach on long lists.

### Fixed
- The counts bar stays above the agent cards' buttons while the page scrolls.

## [0.11.2] - 2026-11-27

### Changed
- **Notices that stay out of the way.** Short messages now stack in a corner (bottom-left on
  computers, above the message box on phones) instead of covering agent cards: at most three, each
  with a timer bar and a close button, paused while you point at it, and shown above open windows
  such as Admin. The same message no longer piles up, and "offline" clears itself when ORCA is back.
- **A clearer Admin workspace.** Admin areas now share consistent navigation, buttons, fields, switches,
  status labels and spacing. The phone layout keeps navigation compact, and embedded managers fit the
  available screen without clipping their content.

## [0.11.1] - 2026-11-27

### Changed
- **A tidier top bar.** The agent bar under the header shows the five agents that matter most
  (anyone who needs you first, then the latest activity) on one line; "+N" opens the Map with the
  rest.
- **Keyboard shortcuts moved to Admin → Shortcuts.** The row of keys under the header is gone; the
  keys still work everywhere, and ? opens the list (people without Admin get a small list instead).

## [0.11.0] - 2026-11-27

### Added
- **One sign-in with ORCA Artifacts.** When the Artifacts app is set to sign people in through ORCA
  (ORCA Artifacts 0.3, `ARTIFACTS_AUTH=orca`), the Artifacts button in the panel opens it already signed in.
  `operio-orca artifact setup` notices this by itself; nothing else to configure.

### Changed
- `operio-orca artifact setup` keeps the app's path (an app served at `https://host/team/artifacts` works),
  and saves nothing when the app refuses the token, so a typo never replaces a working setup.

## [0.10.0] - 2026-11-26

### Added
- **ORCA Artifacts.** Your agents can put reports, trackers and dashboards in
  [ORCA Artifacts](https://github.com/Operio-work/orca-artifacts), the app for your team's live pages and
  dashboards. What they send arrives as a draft; a person approves it there before anyone sees it.
  `operio-orca artifact setup URL TOKEN` connects ORCA to the app; `artifact publish PATH` sends a page
  (a folder with index.html) or a dashboard; `artifact data NAME FILE` refreshes the numbers of
  something already approved. The new **Publish to ORCA Artifacts** skill teaches agents how, and an
  Artifacts button in the panel opens the app once it is set up.

## [0.9.0] - 2026-11-26

### Added
- **Industry packs.** An industry pack is a set of ready-made agents, document templates with
  examples, and routines for one kind of business. A pack your provider gives you shows in Saved
  agents under Industry packs; one tap adds its agents, copies its templates into your desk folder
  and adds its routines switched off, so nothing runs until you turn it on. Admins manage them with
  `operio-orca packs add|remove|list`.

### Fixed
- The Saved agents dialog scrolls as one, so the list is no longer squeezed above the starters;
  on phones a starter's Add button sits under its text.

## [0.8.0] - 2026-11-26

### Added
- **Starter agents.** Saved agents now offers five ready-made agents for everyday office work:
  Communicator (answers repeat customer questions from your own documents), Writer (documents
  from your own templates), Researcher (finds anything in your documents and says where),
  Reporter (daily or weekly one-page brief) and Chaser (keeps track of what you are waiting for
  and drafts polite nudges). One tap adds the agent and installs the skills it needs; you can
  edit everything after. English and Spanish. They draft only: nothing is sent.
- **Two new skills:** Template fill (fills your own templates and marks anything missing instead
  of inventing it) and Follow-up tracker (one list of what you are waiting for, nudges when due,
  hands it back to you after two).

## [0.7.1] - 2026-11-21

### Fixed
- Putting an agent to sleep while it ran a command no longer adds a "Stopped" line to that
  command's output.

## [0.7.0] - 2026-11-21

### Added
- **Put an agent to sleep.** Every agent has Sleep now, 15m and 1h. A sleeping agent is paused:
  it uses no CPU and no tokens, and its window stays as it was. Sleeping agents show in their own
  zone: a Sleeping section on the Map, the Waiting Room floor in the Office and the shore on the
  Island, with how long they have slept and a countdown when a wake time is set.
- **Wake and Finish.** Wake picks up where the agent stopped (it is nudged only if it was working
  when it went to sleep and has since stalled). Finish ends the job, with a second tap to confirm.
  Wake times survive a panel restart.

### Fixed
- The Island and Holo clocks showed nothing in some languages (an error on every frame).

## [0.6.2] - 2026-11-20

### Changed
- OpenCode and Ollama agents can use the transcript Reader, including exact replies, unanswered
  questions, permission choices and session token totals. Older Node versions keep the screen Reader.

## [0.6.1] - 2026-11-20

### Changed
- **An agent opens full screen on a computer.** Its window now fills the screen (output, recap and
  reply box get all the room) instead of a centred box. Phones are unchanged.

## [0.6.0] - 2026-11-19

### Changed
- **Admin is one full-screen page.** A sidebar groups every area: Overview, Team (People & access,
  Saved agents, Accounts), What agents use (Tools and the web browser, Skills, Knowledge,
  Templates, Routines) and Settings (API keys, Activity, Security). Each area opens in place: no
  more dialogs on top of dialogs. The Overview shows a card with the count for each area. On a
  phone the sidebar is the first screen and Back returns to it. The header buttons (Routines,
  Saved agents, Templates in the message box, API keys) still open the same screens on their own.
- Opening or starting an agent from Saved agents inside Admin closes Admin so the agent shows.
- Templates inside Admin are for managing: a tap edits a template instead of pasting it.

### Fixed
- **Skills and Knowledge could not be opened** from Admin (their buttons did nothing since the
  header buttons were removed).
- Admin → Activity linked to a Usage page that the open-source panel does not have.

## [0.5.2] - 2026-11-19

### Fixed
- **Reader (Claude agents) shows the whole session:** it read only the last 4 MB of the transcript,
  so a long session lost most of its messages and steps. The transcript is now read once and then
  only what was added. Messages typed while the agent was busy show; after a compaction a short
  marker shows instead of the summary as your message; failed or refused steps are marked; folds
  you opened stay open. The panel asks only for new blocks while an agent works.

### Changed
- **No "Explain step N" reply chips** (they were not useful enough). Yes/No, Go, Done, Merged and
  Wrap up stay.
- **Faster, lighter panel:** requests at the same moment share one agent list (any change resets
  it), a pane's shell is looked up once instead of on every agent request, and tab layouts are read
  again only when their panes change (or every 15 s).

## [0.5.1] - 2026-11-18

### Fixed
- **Journal:** a page opened with *Test a page* (or `operio-orca browser test`) showed as "? opened …";
  it now reads "operio-orca browser test opened …".

## [0.5.0] - 2026-11-18

### Web browser
- **`operio-orca browser on | off | reset | status | test URL`:** agents can open web pages, read
  them and take screenshots. Off by default. Uses the Chrome, Chromium, Edge or Brave already on the
  computer (`OPERIO_ORCA_BROWSER_EXECUTABLE` to choose one) in its own profile, always with the
  browser's sandbox; on Linux without one it prints the install line and stops. The engine
  (`@playwright/mcp` 0.0.85, Apache-2.0) installs into `~/.config/operio-orca/browser/engine`.
- **Built-in tool *Web browser*** in Admin → Tools (only `operio-orca browser` can change or remove
  it). In front of the engine ORCA offers only open/read/screenshot/find/wait/tabs, refuses
  `file://`, logins in URLs, this computer, private networks and names that resolve to them, keeps
  file names inside the agent's `runs/<name>/shots` (0600), marks page text as data, and keeps API
  keys out of the browser's environment.
- **Journal:** page opened, address refused, tool refused, asked / approved / declined / expired,
  level changed, browser on/off/reset (EN/ES).
- **Panel:** Admin → Tools has a *Web browser* card: on/off (turning on installs the engine), which
  browser, engine version, which saved agents have it, and *Test a page* with the result. Not shown on
  hosted panels. The generic Tools list no longer offers to edit or remove it.
- **Form filling, each submit approved (`operio-orca browser forms on|off`, or the switch on the card):**
  agents may also type, choose and click. Typing and clicks on form fields go through; every click on
  a button or link, Enter, typing with submit and accepting a page dialog waits for a person. The
  approval card (bottom right, phone alert too) shows the agent, the page, the element *as the page
  names it* next to the agent's description, the fields filled so far (passwords hidden) and a
  screenshot. Answered by the person holding the agent, else an admin; unanswered after 15 minutes =
  nothing sent. Payment fields (card, CVV, expiry, IBAN, CLABE, account numbers) are never typed.
  At most 3 open requests per agent; requests live in memory (a restart answers "gone").
- **Allowed sites per saved agent:** tick *Web browser* and an optional list appears (one site per
  line; `https://www.example.com/menu` is kept as `example.com`, which covers its subdomains).
  Empty = any public site. Checked on every address the agent opens.
- **New free pack *Website & Google Profile Check* (Monday 09:00, report, off until you turn it on):**
  reads `~/orca-desk/business.txt` (name, city, website, Google Maps link, phone, address, hours),
  opens the site (up to 10 internal links) and the Google listing, and writes the differences,
  broken links, out-of-date items and the top 3 fixes. Read only: it never clicks or types.
- **Routines can ask for tools:** optional `"tools": ["web-browser"]` in `routine.json` (Claude only)
  gives the run those Admin → Tools servers. The browser's own tools are pre-allowed for saved agents
  and routines (no per-tool question; ORCA's approval card still guards every submit).
- `operio-orca doctor` reports the browser once it was turned on; `operio-orca backup` leaves out the
  browser engine and its profile (cookies).

### Languages
- **French, Portuguese (Brazil) and Italian packs updated** for everything added since 0.4.0: the
  web browser card and approval cards, allowed sites, worker requests, accounts, tools and secrets in
  the Journal, and the Admin notes. Machine-translated; review pending.

### Fixed
- **Journal:** turning the web browser back on said "read only" even when form filling was kept.
- **`operio-orca browser test`** waited 150 s when the browser engine could not start; it now stops at
  once and says to run `operio-orca browser on`.

### Site
- **Free pack pages** say when a pack reads one file (`~/orca-desk/business.txt`) rather than a folder,
  and add the `operio-orca browser on` step for packs that use the web browser.

## [0.4.2] - 2026-11-18

### Fixed
- **Saved agents started without their setup:** since 0.4.0 a Claude saved agent or worker started
  without its instructions, its built-in tool limit (read only / no edit), its MCP tools and its
  model; it ran as a plain Claude. They now reach Claude again.
- **Local models (Ollama) failed to start** with an error in the panel.

## [0.4.1] - 2026-11-17

### Panel
- **Calmer header:** Admin, API keys, phone alerts, light/dark and language move into a **⋯ More**
  menu; the header keeps New, Routines, Saved agents, Journal, Chat and the view picker.
- **Workers close quietly:** a finished worker no longer sends its lead an "Agent … was ended"
  note. Its message starts with the result ("Worker … finished. Result: …") and keeps the worker's
  name after it is gone (it showed "← ?").
- **Journal:** plain EN/ES sentences for workers, worker requests, saved-agent setups, accounts,
  tools and secrets (they showed raw event names).
- Saved agents: a worker request names the setup, and its card no longer clips Approve / Decline.

### Docs
- README (EN/ES): saved agents, teams, workers, MCP tools, accounts and local models.

## [0.4.0] - 2026-11-17

### Panel
- **Saved agents:** set an agent up once (instructions, skills, tools, which account it runs on)
  and start it from Saved agents; **Resume** continues a Claude agent's last conversation. One
  live copy per saved agent. Claude reads the instructions as part of its system prompt; other
  kinds get them as their first message. Files per run in `~/.config/operio-orca/runs/<name>`.
- **Teams (2 levels):** a new link kind, *reports to*. One lead per agent; a lead reports to no
  one. When both run, ORCA links a saved agent to its lead; a member's finished job is offered to
  the lead as a hand-off. `orca-send --team` lists your lead and members.
- **Workers:** a saved setup of type *worker* starts with a task, sends its final reply to its
  lead (or to you) and closes itself, or stops at its time limit (5–480 min). A lead may ask for
  one with `orca-send --spawn <setup> "task"`; a person approves it first. At most 6 at once.
- **Accounts:** several logins per agent kind — Claude and Codex in their own config folders, and
  Google API keys for Gemini and Antigravity (one key serves both). Keys stay in a 0600 file and
  never come back to the page. Hosted panels: accounts are set up by Operio.
- **New agent kinds:** Gemini (`gemini`) and local models through Ollama (`ollama`, via opencode;
  each model runs as a `<model>-orca` copy with a 20k context).
- **Tools (MCP):** Admin → Tools registers MCP servers (stdio or HTTP) with write-only secrets
  (`${NAME}` templates). A Claude agent gets only its servers and only their secrets
  (`--mcp-config`, optionally `--strict-mcp-config`). Free panel: add your own, with a warning;
  hosted panels: Operio staff only.
- **Admin page** (gear): Agents & accounts, Tools, Skills, Knowledge, Templates, Activity,
  Security. Hosted: people are managed in ORCA Host; client admins set up agents.
- **Agent card:** the Reader reads Claude's own transcript (no garbled screen text, menus as
  buttons on idle agents); the Terminal tab is a live, typeable terminal (confirmation first);
  one mode at a time; compact header.
- **Languages:** French, Portuguese (Brazil) and Italian packs (machine-translated, review in
  progress) besides English and Spanish; a language menu; dates and phone alerts follow it.

## [0.3.0] - 2026-11-16

### Panel
- **Map shows agents talking:** when one agent messages another, a line flows between their
  cards, a badge counts the last 24 hours and a dot marks each new message. The server sends
  counts and times only; the message text stays behind the usual permission check.
- **Prompt templates:** a button in the agent's prompt box (key **T**) opens your templates.
  Search, pick, and the text fills in at the cursor with the first `{placeholder}` selected so you
  can type over it. Nothing is sent until you press Send. Free panel: your own templates (Mine).
  ORCA Host adds Company templates (admins edit) and Operio's read-only EN/ES library, which
  ORCA Host writes to `operio-templates.json` (re-read on change, no restart).
- **Skills:** a Skills dialog in the header. The free panel ships three read/draft-only skills
  (Review reply drafts, Weekly owner summary, Bilingual message polish) with Install / Remove.
  A skill is a `SKILL.md` folder in `~/.config/operio-orca/skills/<key>`, linked into
  `~/.claude/skills` and listed in a managed block in `~/.codex/AGENTS.md` and
  `~/.gemini/GEMINI.md` when those folders exist. ORCA never replaces a link, folder or text that
  isn't its own. Limits: 20 files, 256 KB, relative paths only. On ORCA Host the dialog shows
  Operio's gallery and a client admin requests a skill; Operio approves and installs it.
  Journal: `skill.install`, `skill.remove`. `uninstall --purge` removes ORCA's links and blocks.
- **Knowledge for agents:** a Knowledge dialog in the header. Put the business's documents in
  `~/.config/operio-orca/knowledge` (a first-level folder is a collection): md, txt, csv, json,
  html and pdf (needs `pdftotext`, from poppler-utils; without it PDFs are skipped with the
  reason). Up to 5 MB a file and 2,000 files. Search is keyword ranking (BM25) in plain
  JavaScript, re-indexing only what changed. Upload, remove, test a search and see the status
  from the dialog. Journal `kb.add` / `kb.remove` keep the path and size, never the content.
  The first indexed document installs the bundled **business-knowledge** skill, which tells
  agents to look things up with `operio-orca kb search` before stating a fact about the business.
  Hosted panels with `VOYAGE_API_KEY` or `OPENAI_API_KEY` in `llm.env` also rank by meaning
  (hybrid); any failure falls back to keyword results with a note. The free panel is keyword only.
- **Per-agent knowledge access:** limit a collection to some agents by name or tag
  (`kb-access.json`, mode 600); no entry means every agent. "Search as" previews what one agent
  would find. This scopes search results; it is not a security wall.
- **Team chat (ORCA Host):** messages and hand-offs between agents now show in both agents'
  threads, posted as the sending agent and marked `→ receiver`. They are never read for
  `@mentions`, so agents can't set each other off in a loop.
- Phone header: icon buttons slimmed to fit at 360 px.

### CLI
- `operio-orca kb search "question" [-n 5] [--collection NAME] [--json]`, `kb add PATH`,
  `kb remove`, `kb list`, `kb status`, `kb reindex`. Give `-` (or nothing) as the question to read
  it from stdin, so it never sits on a command line; `kb add` reads the file on stdin.
- `operio-orca skills install|remove KEY|list|catalog-set` and
  `operio-orca templates set|show|clear`: used by ORCA Host. JSON is read on stdin, never from
  arguments, and a bad catalogue or library never replaces the good one.

## [0.2.0] - 2026-11-15

### Panel
- **Team chat (ORCA Host only, off in the free panel):** a thread on every agent and one team
  room, unread badges, @mentions with alerts, and `@agent` to send a message to an agent as work
  (with the thread's recent messages); the answer is posted back. Limits: 5 requests per person
  and per agent an hour, 5 waiting per agent. EN ⇄ ES translation of messages with Claude Haiku
  5.5 on the client's own key (`ANTHROPIC_API_KEY` in llm.env, read on each use; no key = no
  Translate links) or a local Ollama model. On when `OPERIO_ORCA_HOSTED=1`; settings
  `OPERIO_ORCA_TRANSLATE` (anthropic | ollama | off), `OPERIO_ORCA_TRANSLATE_MODEL`,
  `OPERIO_ORCA_TRANSLATE_URL`, `OPERIO_ORCA_CHAT_ASKS_PERSON`, `OPERIO_ORCA_CHAT_ASKS_AGENT`,
  `OPERIO_ORCA_CHAT_QUEUE`. The demo seeds a chat for both businesses when run that way.
  `chat.prompt` entries in the Journal. Adds the `@anthropic-ai/sdk` dependency.
- **People on a hosted panel:** ORCA Host signs who each request is from (`X-Orca-User`, HMAC with
  `OPERIO_ORCA_IDENTITY_SECRET`, lib/identity.js); the panel trusts nothing else. Names show in the
  chat, claims and Journal. Viewers comment in the chat and turn alerts on, nothing more; Operio
  staff read a client's chat only when the client allows it. `OPERIO_ORCA_TRANSLATE_KEY` overrides the
  translation key. Both secrets are removed from the environment the agents inherit. Alerts open the right page under a proxy prefix.
- `/api/meta` reports the panel `version`.
- **Map:** every card keeps room for its name and status (a busy map scrolls instead of
  clipping); a hover card on desktop shows the task, last reply, agent and model, folder, jobs
  and context; skeleton boxes while the first answer loads, and a loader while an agent's
  conversation is read.
- **Drag and drop on the map:** drag a card (long-press on a phone) beside a card of another tab,
  onto a card of the same tab to swap, onto a tab to add it there, or onto the bar at the bottom
  for a new tab or a new workspace. Shells move too. `POST /api/agents/:pane/move` gains the
  modes `beside` and `swap`.
- **Reorder the map:** drag a tab box by its header. herdr can't reorder tabs, so this is ORCA's
  own order (`POST /api/map/order`); the desktop keeps its own.
- **Rename workspaces and tabs** from the pencil on a box header (`POST /api/workspaces/:id/rename`,
  `POST /api/tabs/:id/rename`); herdr renames them, so the desktop shows the same names.
- **New agent:** agent cards, a starting model for Claude, folder chips; remembers your last pick.
  The view button names the current view; the phone header no longer overlaps.
- **Office view is now a tower:** one floor per workspace in map order, a lift that comes to the
  floor you hover and carries agents that arrive, leave or move floors, a cheer and a ✓ when a
  job finishes, a red room and roof flag when one needs you, and a sky that follows your clock.
- Switch a Claude agent's model from its card: ⋯ → Model (Fable, Opus, Sonnet, Haiku). Works while
  the agent is idle; the choice is remembered and written to the Journal.
- Fixed: on a card that needs you, the "other" answer field lost the cursor on every refresh, so
  you could not finish typing. The answers are now redrawn only when the question changes.
- An agent's full history is read once per state change; while nothing changed, polls read only
  its screen. Stops full-screen agents (Claude Code) from visibly scrolling their transcript
  in the terminal on every poll.
- **LLM keys** (key icon in the header): add or remove API keys for your agents
  (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, …) and **Apply** to restart herdr so
  they get them; refused, naming the agents, while one is working or asking you. Endpoints
  `GET /api/llm` (names and last 4 characters only), `POST /api/llm/set | unset | apply`
  (same-origin, localhost). Values never come back and never reach the log; the Journal
  redacts key values by name (`*_API_KEY`, `*_TOKEN`, `*_SECRET`) and by shape (`sk-…`,
  `AIza…`, `gsk_…`).
- **New icon and header:** the Node Fin mark (Operio's nodes form the fin) as the app icon and
  favicon; the header reads ORCA · by Operio (EN/ES).
- Phone header: the buttons sit on their own row so the name is never covered; Routines is
  icon-only below 600 px, New below 380 px.
- Fixed: moving an agent while a tab was zoomed did nothing but reported success. The tabs
  involved are unzoomed first, the source tab re-zoomed afterwards, and `move_failed` is returned
  when herdr leaves the pane in place.

### Install
- Both service files load the agents' API keys from `~/.config/operio-orca/llm.env`: the systemd
  units through `EnvironmentFile=-%h/.config/operio-orca/llm.env`, the launchd agents through
  `/bin/sh -c 'set -a; . llm.env; set +a; exec …'`. Agents run inside herdr, so every agent sees
  them. **Existing installs get the new service files with `operio-orca update`** (or by running
  the installer again); until then the keys load only through `operio-orca start`.
- Without a systemd user session (Ubuntu under WSL2 before systemd is turned on, containers), the
  installer now starts the panel by hand so the install ends with it running, and on WSL prints the
  recipe that makes ORCA start with Ubuntu (`[boot] systemd=true` in `/etc/wsl.conf`,
  `wsl --shutdown`, install again). `operio-orca status` says "service: none (started by hand)".

### CLI
- `operio-orca doctor`: one line per check (Node, panel files, herdr, port, service, file modes,
  settings, disk) with the exact fix under every ✗; exit 1 when something is wrong.
  `operio-orca open` opens the panel in the browser (xdg-open, open, or wslview/explorer.exe on WSL).
- `operio-orca logs [panel|herdr|routines] [-n N] [-f]` tails the right log (journalctl when systemd
  runs the panel); routine runs are printed one per line. `operio-orca update --check` compares the
  installed panel and herdr with the installer's pins, installs nothing, exits 2 when behind.
- `operio-orca update` no longer ends with "tmp: unbound variable" (exit 1) after a successful
  update: the temp folder's cleanup ran after the function's variable was gone.
- `operio-orca backup [FILE]` writes a mode-600 tar.gz of `~/.config/operio-orca` (settings,
  routines, drafts, journal, push keys; not the logs). `operio-orca restore FILE` puts it back with
  the panel stopped (or `--force`), keeps the current folder as `…before-restore-<stamp>`, restores
  700/600 modes and never touches the service files or herdr.
- `operio-orca llm set NAME | unset NAME | list | apply | test KIND`: API keys for the agents in
  `~/.config/operio-orca/llm.env` (`NAME=value`, mode 600). `set` takes the value from a hidden
  prompt or stdin, never an argument; `list` shows names and the last 4 characters; `apply`
  restarts herdr only when no agent is working or waiting on you (systemd restart, launchd
  kickstart, or by the pid of the herdr ORCA started by hand); `test claude|codex|opencode|gemini`
  runs that agent once with the keys loaded and prints `ok` or the last stderr line, redacted.
  `operio-orca start` and `run` load the file before starting herdr and the panel; `doctor` shows
  its mode and the names set (✗ with the fix when the mode is not 600). `OPERIO_ORCA_HERDR_BIN`
  now also names the herdr the CLI talks to. Subscription logins stay the agents' own (sign in
  inside the agent's terminal); ORCA stores nothing for them.
## [0.1.0] - 2026-11-09

First public release.

### Panel
- Control panel for AI coding agents running in herdr: agent list, live terminals (xterm.js),
  quick replies, new agents in the folders you choose, optional web push alerts.
- Localhost only: binds `127.0.0.1`, answers only to known `Host` names (blocks DNS rebinding),
  requires a same-origin `Origin` on every change (blocks CSRF), and asks for a confirmation
  before opening a shell.
- Routines tab: install, schedule (plain-language picker, cron under Advanced, or on demand),
  run now, and approve or reject drafts. In-process scheduler; the system crontab is never touched.
  Every run is logged as JSON lines.
- Five free routine packs, off by default, that only read, report or draft:
  Morning Front Desk Brief, Review Reply Desk, Weekly Owner Report, Showing Day Pack,
  Post-Visit Thank-You + Review Ask.
- `operio-orca demo [--lang es]`: two fictional businesses with scripted agents, no API spend.
- **Stop** on a working agent's card interrupts the job with keys that suit the agent (opencode
  never gets ⌃C, which quits it). **End** shows what would be lost first, saves the agent's last
  output, asks it to quit with its own command and closes its pane; its links and tags go with it.
- **Journal** (`/journal.html`, EN/ES): a local, append-only timeline of what you and your agents
  did, with saved output per finished job, filters, search, Markdown export and a **Daily
  review** of each finished day. Files in `~/.config/operio-orca/journal/` (0600), secrets
  redacted before writing, gzip after 7 days, deleted after 90 (`OPERIO_ORCA_JOURNAL_DAYS`).
  No model or outside service is involved.
- The card's output is always open, with a **Reader** view (your messages as bubbles, replies
  as prose, tool work folded) and the raw **Terminal**; the choice is remembered per device.
  Links and a per-agent History move into the ⋯ panel.
- Deeper card history: reads up to 1000 lines, keeps what it already showed when herdr answers
  a short read (and retries it), and holds your scroll position while new lines arrive.
- Demo: End and Stop work on the scripted agents; an ended agent stays gone until `--reset`.

### Installer and CLI
- `install.sh`: Linux (x86_64, arm64) and macOS, no sudo, no Docker. Downloads herdr 0.9.5 and
  this panel release and checks both against sha256 sums pinned in the script.
- systemd user service (Linux) or launchd agent (macOS); `--no-service` to skip.
- `operio-orca start | stop | restart | status | update | demo | uninstall | version`.

### Pinned
- herdr 0.9.5 (Apache-2.0), downloaded from its official GitHub release.
