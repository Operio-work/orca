'use strict';

// ORCA by Operio — the workspace drawn as a live map (or as the 8-bit office, office.js, or the islands, island.js). Every tab is a block, every pane a
// tile at its real position and size, painted by status. Selecting a tile opens the
// sheet (bottom on phones, side panel on desktop) to read, answer and reply.
// Nodes are kept and updated in place, so typing is never wiped by the 3 s refresh.

const POLL_MS = 3000;
const $ = sel => document.querySelector(sel);
const enc = encodeURIComponent;
const mapEl = $('#map');
const sheet = $('#sheet');
const scrim = $('#scrim'); // desktop: blurred workspace behind the agent window; a click on it closes

// ─── i18n (EN / ES) ───────────────────────────────────────────────────────────
const T = {
  en: {
    avatarChoose: 'Choose avatar', agAvatarAuto: 'Automatic', av_dev: 'Developer', av_writer: 'Writer', av_ops: 'Operations', av_research: 'Research', av_sales: 'Sales', av_reception: 'Reception',
    artifacts: 'ORCA Artifacts — reports and dashboards',
    journal: 'Journal — activity and daily review', journalN: 'Journal — {0} days to review',
    stop: 'Stop', stopHint: 'interrupts the job, the agent stays', stopped: '{0} stopped', stopExited: '{0} stopped — and exited', stopStill: '{0} is still working — try Esc or ⌃C',
    endAgent: 'End agent', endTitle: 'End {0}?', endConfirm: 'End agent', ending: 'Ending…', endChecking: 'Checking what it would lose…',
    endHint: 'It is asked to quit, then its pane closes. Its last output is saved in the Journal. Its folder, files and worktree are not touched.',
    endWorking: 'It is working right now — the job stops halfway.', endBlocked: 'It is waiting for an answer.',
    endDirty: '{0} changed files not committed in its folder (they stay there).', endWorktree: 'Worktree {0} stays — remove it later with git worktree remove.',
    endLinked: 'Linked with {0}: the links are removed and they get a note.', endLastWs: 'It is the last pane of {0}, so that workspace closes too.',
    endHolder: '{0} is on it — they get an alert.', endMem: 'Frees about {0} of memory.', endRan: 'Running for {0}.', endNothing: 'Nothing else is lost.',
    endedClean: '{0} ended', endedForced: '{0} ended — it did not quit by itself, its pane was closed', e_end_failed: 'It could not be ended. Check the desktop.', e_not_final: 'Today is not over yet — review it tomorrow.',
    histTitle: 'History', histEmpty: 'Nothing recorded for this agent yet.', histOpen: 'Open in the Journal', histN: '{0} in 7 days',
    chatTeam: 'Team chat', chatAgent: 'Chat about this agent', chatTeamTitle: 'Team', chatRoomSub: 'Everyone on this ORCA',
    chatAgentSub: 'Comments on {0}', chatOpenAgent: 'Open agent', chatPlaceholder: 'Write — @ a person or an agent',
    chatEmptyRoom: 'No messages yet. Say hi to the team.', chatEmptyAgent: 'No comments on this agent yet.',
    chatEnded: 'This agent has ended. Its thread is read-only.', chatDelete: 'Delete', chatDeleted: 'message deleted',
    chatYou: 'you', chatYesterday: 'yesterday', chatShort: '{0} chat', tChat: '{0} unread comments', chatMentioned: '{0} mentioned you',
    chatFollowOn: 'Alerts on — tap to mute this thread', chatFollowOff: 'Alerts off — tap to get alerts for this thread', chatRoomOn: 'Alerts on for every team message — tap to turn off', chatRoomOff: 'Room alerts off (mentions still alert you) — tap to turn on', chatNowOn: 'You’ll get alerts for this thread', chatNowOff: 'Alerts off for this thread — mentions still reach you', chatNeedBell: 'Turn on alerts first: the bell at the top.',
    chatPickAgent: 'agent — gets your message as work',
    chatAskQueued: 'Waiting — {0} is busy', chatAskQueuedN: 'Waiting — {0} is busy ({1} ahead)', chatAskSent: 'Sent to {0} — working…', chatAskDone: '{0} answered',
    chatAsk_gone: '{0} ended before answering', chatAsk_expired: 'Not sent — {0} stayed busy for 2 hours', chatAsk_no_answer: '{0} gave no text answer — see its output', chatAsk_send_failed: 'Could not send to {0}',
    chatAskNo_no_access: 'You can’t send work to {0}.', chatAskNo_limit_person: 'Not sent to {0}: 5 agent requests an hour each.', chatAskNo_limit_agent: 'Not sent: {0} already got 5 requests this hour.', chatAskNo_queue_full: 'Not sent: {0} already has 5 waiting.',
    chatTranslate: 'Translate', chatTranslating: 'Translating…', chatTranslated: 'Translated from {0}', chatShowOriginal: 'Show original', chatShowTranslation: 'Show translation', chatTrFailed: 'Translation failed — try again', chatTrKey: 'Translation needs a working Anthropic API key (Model access)',
    chatAutoTr: 'Auto-translate', chatAutoTrOn: 'Messages in other languages are translated into English', chatAutoTrOff: 'Translate messages in other languages automatically', langName_en: 'English', langName_es: 'Spanish',
    agOpenBtn: 'Saved agents', agFromSaved: 'Start a saved agent', agTitle: 'Saved agents', agIntro: 'An agent you set up once: its instructions, skills and tools. Start it any time; Resume picks up its last conversation. One copy runs at a time.', agPacks: 'Industry packs', agPacksHint: 'A ready team for one kind of business: its agents, routines, templates and example documents. Routines arrive switched off.', agInstallPack: 'Install', agPackDone: 'Installed', agPackIn: '{0} agents · {1} routines (off) · {2} templates', agPackInstalled: '{0} installed: {1} agents, {2} routines (switched off). Files in {3}', agStarters: 'Starter agents', agStartersHint: 'Ready-made agents for everyday office work. Add one, then Start it. You can edit everything after.', agAddStarter: 'Add', agStarterAdded: '{0} added. Tap Start when you need it.', agStarterSkills: 'Skills: {0}', agNone: 'No saved agents yet. Tap New, or add a starter agent below.', agNoneView: 'No saved agents yet. An admin can set them up.', agOff: 'Off', agOn: 'Running', agWorking: 'Working', agNeedsYou: 'Needs you', agOpen: 'Open', agResume: 'Resume', agSkillsN: '{0} skill(s)', agTool_default: 'All tools', agType: 'Type', agTypeAgent: 'Agent (reusable)', agTypeWorker: 'Worker (one task, then closes)', agMinutes: 'Time limit (minutes)', agSpawn: 'Can ask for workers', agSpawnNone: 'No worker setups yet. Create one with Type = Worker.', agSpawnMax: 'At most at once', agWorkerMin: 'Worker · {0} min', agCanSpawn: 'asks for: {0}', agWorkersN: '{0} working', agWorkerIdle: 'Worker', agStartWorker: 'Start worker', agTaskPh: 'The task, with everything the worker needs to do it alone', agNoLeadWorker: 'Report to me (no agent)', agReportTo: 'Report to {0}', agWorkerStarted: '{0} started', agMinLeft: '{0} min left', agSpawnAsk: '{0} asks for a {1} worker', agSpawnOther: 'Waiting for the person who holds it', agApprove: 'Approve', agDecline: 'Decline', agDeclined: 'Declined', e_bad_task: 'Write the task first (4000 characters max).', e_worker_limit: 'Too many workers running. Wait for one to finish.', e_lead_gone: 'The agent that asked is gone.', agTool_noedit: 'No edit tools', agTool_readonly: 'Read only', agToolHint_default: 'Everything the agent normally has.', agToolHint_noedit: 'No Edit/Write tools. The shell still runs, so it can still change files that way.', agToolHint_readonly: 'Reads and searches only. No shell, so it can’t search business documents or message other agents.', agStarting: 'Starting {0}…', agStarted: '{0} is running', agStartedBlocked: '{0} started — it asks something first', agDeleted: '{0} deleted', agSaved: '{0} saved', agModelDefault: 'Default', agLabel: 'Title', agLabelPh: 'e.g. Sales lead', agKindNote: 'This agent gets its instructions as its first message. Skills are listed in them; tool limits apply to Claude only.', agInstructions: 'Instructions', agInstructionsPh: 'Who this agent is, what it does, how it writes, what it must never do.', agSkills: 'Skills', agSkillsNone: 'No skills installed yet. Add them with the Skills button.', agTools: 'Tools',
    e_bad_profile: 'Check the fields: name, agent, model, folder, instructions (8000 characters max) and allowed sites (host names like example.com).', e_profile_exists: 'A saved agent with that name already exists.', e_profile_running: 'That agent is already running — open it, or end it first.', e_no_session: 'Nothing to resume yet — start it fresh.', e_stale: 'Someone else just changed this. Close and open it again.', e_too_many: 'Too many saved agents.', e_has_lead: 'That agent already reports to someone. Remove that link first.', e_lead_has_lead: 'A lead can’t report to anyone (2 levels max). Pick an agent that reports to no one.', e_member_has_members: 'Agents report to this one, so it can’t report to anyone (2 levels max).', e_lead_missing: 'That lead isn’t a saved agent any more.', e_has_members: 'Other saved agents report to this one. Change them first.', agReportsTo: 'Reports to', agNoLead: 'No one', agLeadOf: 'Leads: {0}', agReportsHint: 'When both run, ORCA links them: the lead gets its members’ results to hand on, and they can message each other.', agLeadsHint: '{0} report to this agent, so it can’t report to anyone (2 levels max).',
    adm_tools: 'Tools', admToolsIntro: 'Connect agents to other systems with MCP servers. Add a server once here, then tick it on a saved agent (Claude agents). Keys go in Secrets below: write ${NAME} where a key belongs.', admToolLocal: 'Runs on this computer', admToolReady: 'Ready', admToolMissing: 'Needs secret: {0}', admToolUsedBy: 'used by {0}', admToolNone: 'No tools yet.', admToolAdd: 'Add an MCP server', admToolIdPh: 'id (e.g. github)', admToolNamePh: 'Name shown to people', admToolCmdPh: 'Command (e.g. npx)', admToolArgsPh: 'Arguments, one per line', admToolEnvPh: 'Environment, one per line: NAME=value or NAME=${SECRET}', admToolHeadPh: 'Headers, one per line: Authorization: Bearer ${TOKEN}', admToolSecretHint: 'Never paste a key here — use ${NAME} and set NAME under Secrets.', admSaved2: '{0} saved', admSecrets: 'Secrets', admSecretsHave: 'Set: {0}. Values are never shown again.', admSecretsNone: 'No secrets yet.', admSecretNamePh: 'NAME', admSecretValPh: 'value (empty = clear)', admSecretSaved: '{0} saved', admSecretHow: 'Each agent only gets the secrets of the tools it uses.', agMcp: 'Connected tools (MCP)', agMcpOnly: 'Only these (not my usual ones)', agMcpHint: 'Claude agents only. ⚠ = a secret is missing (Admin → Tools).', agMcpNone: 'No tools yet. Add MCP servers in Admin → Tools.', admBrowser: 'Web browser', admBrowserIntro: 'Lets agents open web pages, read them and take screenshots with the Chrome on this computer, in its own profile (never your everyday browser, logins or passwords). Read only: no clicking, typing or forms. Pages on this computer or your network are refused, and every page opened goes to the Journal. Give it to a saved agent like any tool.', admBrowserOn: 'On (read only)', admBrowserOff: 'Off', admBrowserBroken: 'Needs attention: turn it on again', admBrowserNoAgent: 'no saved agent has it yet', admBrowserInUse: 'open now', admBrowserTurnOn: 'Turn on', admBrowserTurnOff: 'Turn off', admBrowserTurningOn: 'Turning on… (first time: about a minute)', admBrowserTurningOff: 'Turning off…', admBrowserTest: 'Test a page', admBrowserTesting: 'Opening the page…', agSites: 'Web browser: allowed sites (optional)', agSitesPh: 'One per line, e.g. example.com (covers www.example.com). Empty = any public site.', e_bad_url: 'Enter a web address that starts with http:// or https://', e_bad_action: 'Unknown action.', e_builtin_tool: 'The Web browser is built in: turn it on or off in its own card.', admBrowserForms: 'Allow form filling: agents can type and click, and every click, Enter or submit waits for your approval here. Payment fields are never typed. Agents started after this change get the new tools.', admBrowserOnForms: 'On (form filling)', braClick: 'wants to click {0}', braKey: 'wants to press {0}', braDialog: 'wants to accept a page dialog', braSubmit: 'wants to send a form', braDiff: 'The agent calls it “{0}”; on the page it is {1}.', braUnverified: 'ORCA could not match this element on the page: check the screenshot.', braFields: 'Filled in', braShotAlt: 'The page as the agent sees it', braApprove: 'Approve', braDecline: 'Decline', braApproved: 'Approved: the agent goes ahead', braDeclined: 'Declined: nothing was sent', e_gone: 'This request is no longer waiting.', e_browser_off: 'Turn the web browser on first.', e_bad_tool: 'Check the tool: id, command or https URL, and NAME=value lines.', e_tool_in_use: 'A saved agent uses this tool. Untick it there first.', e_secret_missing: 'A tool this agent uses needs a secret that isn’t set (Admin → Tools).', e_bad_secret_name: 'Secret names: CAPITALS, digits and _ (not PATH or HOME).', e_bad_secret: 'The value must be one line.', 
    more: 'More', mmGo: 'Go to', mmJournal: 'Journal', mmView: 'Display', mmTheme: 'Theme', mmNotify: 'Notifications', mmDark: 'Dark', mmLight: 'Light', langLabel: 'Language', ctxNow: 'Context now', ctxTooltip: 'Context the next message sends again', compactNow: 'Compact now', compacted: 'Context compacted · {0} before', compactFailed: 'Could not compact context',
    adm_context: 'Context', admD_context: 'Automatic compaction and recent runs', ctxAdminIntro: 'Set when idle Claude agents compact their context automatically.', ctxAuto: 'Compact idle Claude agents automatically', ctxThreshold: 'Context threshold (tokens)', ctxIdle: 'Idle minutes before compacting', ctxTrigger_commit: 'After a new git commit', ctxTrigger_todos: 'When all todos are complete', ctxTrigger_tests: 'After tests pass following a failure', ctxTrigger_phase: 'On an ORCA phase marker', ctxMinTokensFixed: 'Event triggers need at least 80,000 context tokens.', ctxDebounceFixed: 'At least 10 minutes between compactions.', ctxFocusFixed: 'Fixed compaction focus: Keep decisions, file paths, open bugs, and the next step. Drop failed attempts and raw tool output.', ctxPhaseHelpFixed: 'An agent can mark a phase with: operio-orca-send phase <name>.', ctxTriggerRun_commit: 'Git commit', ctxTriggerRun_todos: 'All todos complete', ctxTriggerRun_tests: 'Tests recovered', ctxTriggerRun_phase: 'Phase marker', ctxTriggerRun_threshold: 'Token threshold', ctxLastRuns: 'Recent compactions', ctxNoRuns: 'No compactions yet.', ctxSave: 'Save context settings', ctxSaved: 'Context settings saved', ctxRunAuto: 'Automatic', ctxRunManual: 'Manual',
    back: 'Back', admOpen: 'Admin', adm_avatars: 'Avatars', admAvatarSet: 'Active avatar set', admAvatarIntro: 'Choose which installed avatar set ORCA uses for agent looks. Additional sets are discovered in the data directory.', admAvatarSaved: 'Avatar set saved', agAvatar: 'Avatar look', admD_routines: 'Scheduled runs and drafts to approve', admD_templates: 'Ready-made messages', admD_knowledge: 'Business documents agents search', admD_skills: 'Step-by-step know-how', admD_tools: 'Connections and the web browser', admD_accounts: 'Logins the agents run on', admD_agents: 'Agents set up once and reused', admD_people: 'Who can open ORCA', admOverviewIntro: 'Everything you set up for your agents, in one place. Pick an area.', admG_setup: 'Settings', admG_work: 'What agents use', admG_team: 'Team', adm_keys: 'API keys', adm_routines: 'Routines', adm_accounts: 'Accounts', adm_overview: 'Overview', admTitle: 'Admin', adm_people: 'People & access', adm_agents: 'Saved agents', adm_skills: 'Skills', adm_knowledge: 'Knowledge', adm_templates: 'Templates', adm_activity: 'Activity', adm_security: 'Security', admPeopleIntro: 'Who can open ORCA on this panel, and what they can do. Admins see and run everything. Members only work with agents in their folders, and their terminals are sandboxed.', admAllowlist: 'Only people on this list can open ORCA', admAllowOn: 'On: anyone not on the list is turned away.', admAllowOff: 'Off: anyone who reaches this panel on the private network gets in. Turn it on.', admLoginPh: 'their sign-in email', admAdd: 'Add', admNamePh: 'Name', admRoleAdmin: 'Admin', admRoleMember: 'Member', admRemove: 'Remove', admYou: 'you', admFolders: 'Folders', admFoldersPh: 'Folders, comma-separated (e.g. ~/Projects/client)', admRolesHint: 'Changes apply right away, no restart. You can’t remove yourself as admin here, so you can’t lock yourself out.', admSaved: 'People & access saved', admUnsaved: 'Save or cancel your changes first', admDiscardConfirm: 'Discard your unsaved changes and leave?', admSaving: 'Saving…', admAgentsIntro: '{0} saved agent(s), {1} extra account(s). Set up agents once (instructions, skills, tools) and the logins they run on.', admSkillsIntro: '{0} skill(s) installed. Skills teach agents a task step by step.', admKnowledgeIntro: '{0} document(s). Business documents agents search before answering.', admTemplatesIntro: 'Company templates are edited where they are used: in any agent’s message box, open Templates (key T) → Company.', admActivityIntro: 'What people and agents did, day by day, in the Journal.', admSecList: 'Access list', admSecSingle: 'Single user: no list, everyone is admin', admSecOn: 'On · {0} people', admSecOffN: 'Off · {0} listed', admSecSandbox: 'Terminal sandbox for members', admSecPin: 'Your shell PIN is set', admSecPush: 'Phones getting alerts', admYes: 'Yes', admNo: 'No', e_bad_login: 'That isn’t a sign-in email.', e_duplicate_login: 'That person is already on the list.', e_bad_role: 'Pick Admin or Member.', e_bad_folder: 'Folders must be inside your home folder.', e_need_admin: 'With the list on, keep at least one admin.', e_keep_yourself: 'Keep yourself on the list as an admin (so you can’t lock yourself out).',
    chatAnswerTook: 'answered in {0}', chatSeeOutput: 'See full output', chatNoText: 'Finished without a text reply.', chatAgentTag: 'agent', tplOpen: 'Prompt templates', tplTitle: 'Prompt templates', tplNew: 'New', tplSearch: 'Search templates', tplName: 'Name', tplText: 'Text', tplWho: 'Who can use it', tplHint: 'Tip: write {client} or {date} — after you pick the template, the first {…} is selected so you can type over it.', tpl_personal: 'Mine', tpl_company: 'Company', tpl_operio: 'Operio library', tplScopeMine: 'Only me', tplScopeCompany: 'Everyone on this panel', tplUse: 'Use', tplEdit: 'Edit', tplDelete: 'Delete', tplDeleteSure: 'Delete?', tplYes: 'Yes, delete', tplNone_personal: 'No templates yet. Tap New — or write a prompt first, then New saves it.', tplNone_company: 'No company templates yet.', tplNone_operio: 'Nothing from Operio yet.', tplNoMatch: 'No template matches.', tplSaved: 'Template saved', tplDeleted: 'Template deleted', tplFilled: 'Template added — edit, then send', tplReadOnly: 'From Operio — read-only', skOpen: 'Skills', skTitle: 'Skills', skIntroLocal: 'Skills teach your agents a task, step by step. Install one and your agents use it when a request matches. These only read and draft — nothing is sent.', skIntroHosted: 'Skills teach your agents a task, step by step. Ask for one and Operio reviews it and installs it for your team.', skIntroHostedView: 'Skills your agents can use. Your admin can ask Operio for more.', skInstalled: 'Installed v{0}', skRequested: 'Requested — Operio reviews it', skRejected: 'Not approved', skFailed: 'Install failed — Operio is on it', skAvailable: 'Available', skInstall: 'Install', skRemove: 'Remove', skRequest: 'Request', skRequestAgain: 'Ask again', skInstalledToast: '{0} installed — your agents use it from their next task', skRemovedToast: '{0} removed', skRequestedToast: 'Requested — Operio reviews it', skNone: 'No skills here yet.', skNoneHosted: 'Operio hasn’t shared skills with this panel yet.',
    kbOpen: 'Knowledge', kbTitle: 'Knowledge', kbIntro: 'Your agents search these documents before they answer questions about your business, and say where they read it.', kbIntroView: 'Your agents search these documents before they answer questions about your business. Your admin adds and removes them.',
    kbStatus: '{0} documents · {1} passages', kbSemOn: 'Meaning search on ({0})', kbSemFree: 'Keyword search', kbSemNoKey: 'Keyword search — add a Voyage or OpenAI key for meaning search', kbTry: 'Try a question', kbTryPh: 'e.g. What time do you close on Saturday?', kbAsk: 'Search', kbSearching: 'Searching…', kbNoHits: 'Nothing found — your agents will say so instead of guessing.',
    kbAdd: 'Add documents', kbDrop: 'Drop files here or tap to choose', kbTypes: 'md, txt, csv, json, html, pdf · 5 MB each', kbFolder: 'Folder (optional)', kbFolderPh: 'e.g. prices', kbNone: 'No documents yet. Add your price list, hours, policies or FAQ.', kbRoot: 'No folder',
    kbIndexed: '{0} passages', kbIndexed1: '1 passage', kbSkipped: 'Not searchable: {0}', kbRemove: 'Remove', kbRemoveSure: 'Remove?', kbYes: 'Yes, remove', kbAdded: '{0} added', kbRemoved: '{0} removed', kbAdding: 'Adding {0}…', kbTooBig: '{0} is over 5 MB', kbBadType: '{0}: only md, txt, csv, json, html or pdf',
    kbR_pdf: 'PDF reader not installed on this computer (pdftotext)', kbR_large: 'over 5 MB', kbR_type: 'file type not supported', kbR_text: 'not a text file', kbR_scan: 'the PDF has no text (scanned?)', kbR_pdfbad: 'the PDF could not be read', kbR_many: 'over 2,000 documents',
    kbE_bad_path: 'That file name can’t be used — letters, numbers, spaces, . _ - only', kbE_bad_type: 'Only md, txt, csv, json, html or pdf files', kbE_too_large: 'That file is over 5 MB', kbE_too_long: 'That file is over 5 MB', kbE_too_many_files: 'Already 2,000 documents — remove some first', kbE_empty_file: 'That file is empty', kbE_admins_only: 'Only your admins can change the documents', kbE_empty_query: 'Type a question first', kbE_bad_collection: 'That folder name can’t be used', chatA2aTo: '→ {0}', chatA2aHand: '→ {0} · hand-off',
    kbAcc: 'Agents', kbAccAll: 'All agents', kbAccOnly: 'Only {0}', kbAccTags: 'Tags', kbAccNames: 'Agents', kbAccNoTags: 'No tags yet — tag agents on their cards.', kbAccNoAgents: 'No named agents open.', kbAccSaved: '{0}: {1}', kbAccEditOf: 'Who searches {0}',
    kbAccHint: 'A folder can be limited to some agents, by tag or by name, so each agent searches only what its work needs. This keeps search focused; it is not a security wall — agents that run as the same user could still open the files directly.',
    kbAs: 'Search as', kbAsPerson: 'A person (every folder)', kbAsAll: 'As {0}: every folder', kbAsLeftOut: 'As {0}: leaves out {1}', kbE_bad_access: 'That list of agents or tags can’t be used', kbE_kb_denied: 'That agent may not search that folder', kbE_no_such_agent: 'That agent is gone — pick another',
    e_slow_down: 'Too many messages — wait a moment.', e_too_long: 'Too long — 2,000 characters at most.', e_too_late: 'Messages can be deleted only in the first 5 minutes.', e_ended: 'This agent has ended.',
    byOperio: 'by Operio', new: 'New', save: 'Save', close: 'Close', send: 'Send', focus: 'Show on desktop', clear: 'Clear name',
    needsYou: 'Needs you — answer with a key',
    placeholder: 'name this agent', unnamed: 'unnamed', shell: 'shell',
    kindClaude: 'Claude', kindShell: 'Shell', kindHermes: 'Hermes', kindOpencode: 'opencode', kindAgy: 'Antigravity', kindCodex: 'Codex',
    openShell: 'Open shell', newShell: 'New shell', shellTile: 'shell', lockNow: 'Lock', termFoot: 'Mirrors the pane — keys you type go straight to the shell.', termOpen: 'Open terminal', 
    
    e_shell_locked: 'Confirm opening a shell first.', e_confirm_needed: 'Confirm opening a shell first.', e_not_ready: 'That draft isn’t ready to approve.', e_bad_schedule: 'That schedule isn’t a valid cron line (5 fields).', shellConfirmTitle: 'Open a real shell?', shellConfirmSub: 'A shell types straight into this computer as you. Anyone who can reach this page can use it. Shells stay open for {0} min after you confirm.', shellConfirmGo: 'Open shell', shellConfirmed: 'Shells open for {0} min', 
    memTitle: 'Memory', memAgents: 'Agents {0}', memMachine: 'Machine {0} / {1}', memSwap: 'Swap {0} / {1}', memProcs: '{0} processes', memSwapped: '+{0} swapped', memNone: 'not measured', memEmpty: 'No agents running', memOpen: 'Open {0}',
    linksTitle: 'Links', relWaitsOn: 'Depends on', relFeeds: 'Feeds', relTalk: 'Talks with', relReportsTo: 'Reports to', relLeads: 'Leads', linkAdd: 'Link', linkRemove: 'Remove link with {0}', linkPick: 'Pick an agent', linkNone: 'No links yet', linkAdded: 'Linked with {0}', linkRemoved: 'Link removed', linksN: '{0} linked', tabTeam: 'Team', tabSettings: 'Settings', cardMore: 'Team, history and settings', worksWith: 'Works with', tagsTitle: 'Tags', crewHint: 'Names you reuse. Pinned names come first when you name an agent.', histToday: 'Today', histYesterday: 'Yesterday', linkNoOthers: 'Start another agent to link it with this one.', saysWaitsOn: 'When {1} finishes, you decide whether its result goes to {0}.', saysFeeds: 'When {0} finishes, you decide whether its result goes to {1}.', saysTalk: '{0} and {1} can send each other messages.', saysReportsTo: '{1} leads {0}: it can give {0} work, and you can pass results up.', saysLeads: '{0} leads {1}: it can give {1} work, and you can pass results up.',
    linkHint: 'Nothing passes between agents without your OK.', linkNew: 'Add a link', tabChat: 'Chat', chatNone: 'This agent has no chat yet.', sideClose: 'Close the side panel', rdSize: 'Text size', rdSmaller: 'Smaller text', rdBigger: 'Bigger text',
    handTitle: '{0} finished', handTo: 'Hand its result to {0}?', handNote: 'Note for {0} (optional)', handSend: 'Send to {0}', handDismiss: 'Not now', handSent: 'Handed to {0}', handQueued: 'Queued for {0} — it gets it when idle', handBadge: 'Hand-off', tHand: 'hand off', tWaits: 'waits on {0}', tMsgs: '{0} messages in 24h',
    msgsTitle: 'Messages', msgNone: 'No messages yet', msgIntro: 'ORCA note', msgHandoff: 'Hand-off', msgQueued: 'queued', msgFailed: 'not delivered', tTalk: '{0} ↔ {1} · {2} messages in 24h · last {3} ago', tTalkQueued: ' · {0} waiting', tTalkOpen: 'Open the messages',
    e_link_exists: 'Those two are already linked that way.', e_link_cycle: 'That would make them wait on each other.', e_link_self: 'Pick another agent.',
    memHint: 'RAM each agent uses, counting everything it started (tools, MCP servers, dev servers). Shared memory is split fairly, so the rows add up to the agents total. Updates every 15 s.',
    replyPlaceholder: 'Message this agent…', suggest: 'Name it “{0}”',
    st_working: 'working', st_idle: 'idle', st_blocked: 'needs you', st_done: 'done', st_unknown: 'starting',
    c_blocked: 'needs you', c_working: 'working', c_idle: 'idle', all: 'All', unnamedOnly: 'Unnamed', mineOnly: 'Mine', claimBtn: 'Claim', claimYou: 'You', claimRelease: 'Release', claimTake: 'Take over', claimTakeSure: 'Take from {0}?', claimTip: '{0} is on it (since {1} ago). Anyone can still act on it.', claimFree: 'Nobody is on it — tap to claim it', claimMine: 'You are on it — tap to release', claimedToast: 'You’re on {0}', releasedToast: 'Released {0}', takenToast: '{1} took over {0}', claimedBy: 'with {0}', claimMe: 'Claim it (me)', claimTakeMe: 'Take it over (me)', assignTo: 'Assign to {0}', assignTeam: 'Assign to {0} (everyone)', teamAssigned: '{1} made {0} an {2} task — it’s with everyone', assignedToast: '{0} is now with {1}', assignedYou: '{1} assigned you {0}', reassigned: '{2} gave {0} to {1}',
    tab: 'Tab {0}', none: 'No agents in the workspace yet. Start one with New.',
    offline: 'Can’t reach ORCA — retrying…', focused: '{0} is now in front on the desktop', saved: 'Named {0}',
    cleared: 'Name cleared', empty: '(no output yet)', sent: 'Sent to {0}', keySent: '{0} sent',
    armCtrlC: 'Tap ⌃C again to stop {0}', addTag: '+ tag', tagPrompt: 'tag, tag', removeTag: 'Remove tag {0}',
    newTitle: 'Start a new agent', name: 'Name', kind: 'Agent', folder: 'Folder', where: 'Where',
    rnTitle: 'Rename', rnWs: 'Workspace', rnTab: 'Tab', rnSave: 'Save', rnSaving: 'Saving…', rnHint: 'Changes the names on the desktop too.', rnFor: 'Rename {0}', spCollapse: 'Collapse {0}', spExpand: 'Expand {0}', spNeeds: '{0} needs you', rnDone: 'Renamed to {0}', e_not_admin: 'Only an admin can rename workspaces and tabs.',
    orderSaved: 'Map order saved', orderTip: 'Drag to reorder the map',
    dndHint: 'Drop on a card to place it beside it, on a tab to add it there, or:', dndNewTab: 'New tab in {0}', dndNewWs: 'New workspace', dndSwap: 'Swap', dndRight: 'Right', dndBelow: 'Below', dndInto: 'Add here', dndSwapped: '{0} swapped with {1}',
    namePh: 'e.g. invoices', loadingOut: 'Reading the conversation…', modelDefault: 'Default', modelDefaultHint: 'its usual model',
    kd_claude: 'Anthropic · Claude Code', kd_hermes: 'Hermes Agent', kd_opencode: 'Open source · any model', kd_agy: 'Google · Antigravity', kd_codex: 'OpenAI · Codex CLI', kd_shell: 'Plain terminal',
    md_fable: 'frontier', md_opus: 'deep work', md_sonnet: 'balanced', md_haiku: 'fastest',
    pk_kind: 'Agent', pk_model: 'Model', pk_folder: 'Folder', pk_place: 'Place', pk_task: 'Task', pk_last: 'Last reply', pk_jobs: 'Jobs (24 h)', pk_ctx: 'Context', pk_with: 'With', pk_open: 'Click to open · drag to move', pk_openScene: 'Click to open', pk_shell: 'Shell pane — click to open, drag to move',
    newTab: 'New tab', inTab: 'Split into {0}', newHint: 'Opens a pane in the workspace and starts the agent there. Takes up to a minute.',
    cancel: 'Cancel', start: 'Start', starting: 'Starting…', started: 'Started {0}',
    startedBlocked: 'Started {0} — it’s asking something first. Answer it in the panel.',
    alerts: 'Phone alerts', alertsOn: 'Alerts on — a test alert is on its way', alertsOff: 'Alerts off on this device',
    alertsNeedHttps: 'Alerts need the installed app over HTTPS (for example through tailscale serve).', alertsDenied: 'Notifications are blocked for this site in the browser settings.',
    llmKeys: 'LLM keys', llmTitle: 'LLM keys', llmIntro: 'API keys your agents use, kept in {0} (owner-only) and loaded for their next run. Signed in with a subscription? Nothing to add here: sign in inside the agent’s own terminal.',
    llmNone: 'No keys set', llmName: 'Name', llmValue: 'Value', llmAdd: 'Add key', llmRemove: 'Remove', llmRemoveOf: 'Remove {0}', llmSaved: 'Saved {0} — press Apply so agents get it', llmRemoved: 'Removed {0}',
    llmApply: 'Apply', llmApplying: 'Applying…', llmApplyHint: 'Apply restarts the agent service so running agents get the keys. It closes every agent pane, so it waits until none is working or asking you.',
    llmApplied: 'Agent service restarted — agents started from now on see the keys', llmNotRunning: 'Agent service is not running; the keys load when it starts', llmNotManaged: 'ORCA did not start the agent service, so it was not restarted — restart it yourself.',
    llmBusy: 'Not now: {0} still working or waiting on you. Apply when they are idle.', llmDemo: 'Not available in the demo.',
    e_llm_bad_name: 'Name: upper case letters, digits and _, starting with a letter (ANTHROPIC_API_KEY).', e_llm_empty: 'Paste the key first.', e_llm_bad_value: 'That value has a character that cannot go in llm.env (no spaces or quotes; one line).',
    e_demo: 'Not available in the demo.', e_apply_failed: 'The restart did not finish. Check the ORCA server log for details',
    themeToggle: 'Light / dark', agentsIn: '{0} agents', paneOf: 'pane {0}',
    details: 'Details', asks: 'Asks: {0}', shellTabs: '{0} shell tabs, no agent',
    k_enter: 'Enter', k_esc: 'Esc', 'k_ctrl+c': 'Ctrl C', k_up: 'Up', k_down: 'Down', k_tab: 'Tab',
    e_blocked: 'It’s waiting on a question — answer it with a key first.',
    modelTitle: 'Model', modelSet: '{0} now runs on {1}', modelWait: 'You can switch once it stops working.', modelAsk: 'Answer its question first, then switch.', modelUnknown: 'Not set from here yet — it runs on its starting model.',
    e_busy: 'It’s working — switch the model when it stops.', e_no_models: 'This kind of agent can’t switch models from here.',
    e_gone: 'That agent is gone — the map will catch up in a moment.',
    e_question_gone: 'The question changed on screen — nothing was sent. Look again.',
    e_claimed_by_other: 'Someone else is on it — use Take over.',
    e_not_asking: 'It isn’t asking anymore — nothing was sent.',
    ansOther: 'Other…', ansOtherPh: 'Type your answer', ansSend: 'Send', ansNext: 'Next', ansKeys: 'Keys', ansSure: 'Sure? {0}', ansSent: 'Answer sent', ansOf: '{0} of {1}', ansMulti: 'Pick one or more', ansBack: 'Back',
    e_tab_gone: 'That tab was closed. Pick another place.',
    e_stalled: 'The agent didn’t start on it. Check the output and try again.',
    e_timeout: 'The workspace took too long to answer. Try again.',
    e_workspace: 'The workspace refused that. Check the output, then try again.',
    e_unreachable: 'Can’t reach the workspace on the desktop. Is it running?',
    e_start_failed: 'The new pane didn’t open. Try again, or pick another tab.',
    e_folder_outside: 'Pick a folder inside your home folder.',
    e_folder_missing: 'That folder doesn’t exist. Check the path.',
    e_not_folder: 'That path is a file, not a folder.',
    e_bad_kind: 'Pick an agent from the list.',
    e_bad_name: 'Names: 1–40 letters, numbers, spaces or . _ : -',
    e_bad_agent_name: 'Agent names: start with a lowercase letter, then lowercase letters, digits, - or _ (32 max).',
    crewTitle: 'Name it', crewMore: 'Saved names', pin: 'Pin {0} to the crew', unpin: 'Unpin {0}', hideName: 'Remove {0} from the list',
    taken: '{0} is already in use', nameAsk: 'name?', crewKey: 'Press {0} for {1}', pinned: '{0} pinned', unpinned: '{0} unpinned', hidden: '{0} removed from the list',
    tagSaved: 'Saved tags', tagNoneYet: 'No saved tags yet — type one and press Enter', tagNoMatch: 'No saved tag matches', tagNew: '+ new “{0}”', tagForget: 'Forget tag {0} (not on any agent)', tagForgotten: 'Forgot {0}', tagDone: 'Done', tagMax: 'Up to 6 tags per agent', tagUsedBy: 'on {0} agents', e_tag_in_use: 'That tag is still on an agent.',
    e_bad_tags: 'Tags: up to 6, letters, numbers, _ or -, 20 characters each.',
    e_empty: 'Type a message first.', e_too_long: 'That message is too long (4,000 characters max).',
    e_generic: 'Something went wrong. Try again.', e_title_required: 'Give the template a name', e_body_required: 'The template needs some text', e_too_many: 'Too many templates (200 max)', e_read_only: 'Operio templates are read-only', e_conflict: 'A skill with that name is already there and isn’t ORCA’s — it was left alone', e_not_ours: 'That skill wasn’t installed by ORCA — it was left alone', e_bad_key: 'That skill name isn’t valid', e_too_large: 'That skill is too big (256 KB max)', e_too_many_files: 'That skill has too many files (20 max)', e_bad_path: 'That skill has a file name ORCA can’t use', e_no_skill_md: 'That skill has no SKILL.md', e_bad_front_matter: 'SKILL.md needs a name and a description at the top',
    ws: 'Workspace {0}', move: 'Move', moveTitle: 'Move {0}', moveTo: 'To', moveNewTab: 'New tab',
    moveBeside: 'Beside {0}', moveNewWs: 'New workspace', wsName: 'Workspace name', moving: 'Moving…', moved: '{0} moved to {1}',
    moveHint: 'The agent keeps running — only its place on the desktop changes.',
    sleep: 'Sleep', sleeping: 'Sleeping', sleepingFor: 'Sleeping {0}', wake: 'Wake', finish: 'Finish', confirmFinish: 'Confirm finish?',
    sleepNow: 'Sleep now', sleep15: '15m', sleep60: '1h', wakeIn: 'Wakes in {0}', waitingRoom: 'Waiting Room', shoreTitle: 'On the Shore — Waiting for a Boat', sleepEmpty: 'No agents sleeping.',
    e_already_sleeping: 'This agent is already sleeping.', e_not_sleeping: 'This agent is not sleeping.', e_bad_request: 'Choose a wake time from 1 minute to 24 hours.',
    moveLast: 'This is the last pane in {0}, so {0} closes after the move.',
    e_same_place: 'It’s already there. Pick another place.',
    e_ws_gone: 'That workspace was closed. Pick another place.',
    e_move_failed: 'The move didn’t finish. Check the desktop and try again.',
    officeView: 'Office view (8-bit)', kNew: 'new', kNeeds: 'needs you', kNext: 'next', kPrev: 'previous', kShow: 'show on desktop', kReply: 'reply', kTpl: 'templates', kRename: 'rename', kMap: 'map', kOffice: 'office', kIslands: 'islands', kHolo: '3D', holoView: 'Holo table (3D)', zoom: 'Zoom', zoomed: 'Zoomed!', kZoom: 'zoom on desktop', zoomKey: 'Show on desktop, zoomed (Z)', zoomedToast: '{0} is in front, zoomed', ctxWord: 'context', ctxLabel: 'Context used: {0}%{1}', recapLabel: 'Recap', recapNext: 'Next', rdReader: 'Reader', rdThinking: 'Thinking…', rdTokens: '{0} tokens', rdCtxOf: '{0} of {1}', rdTerm: 'Terminal', rdAnswerBelow: 'Answer with the buttons below.', rdPermission: 'Permission request', ltLocked: 'The live terminal needs your PIN.', ltUnlock: 'Unlock with PIN', rdYou: 'You', rdSteps: '{0} steps', rdStep: 'Step', viewClient: 'Simple view', viewClientOn: 'Simple view: only what the business needs', viewClientOff: 'Full view: agent details shown', rdFailed: '{0} failed', rdCompacted: 'Earlier conversation compacted', rdCopied: 'Copied {0}', freshTag: 'New', freshAria: 'just finished', finHead: '{0} finished', finTook: 'took {0}', finOpen: 'Open', finDismiss: 'Dismiss', finAll: 'Dismiss all', termLight: 'Terminal: light', termDark: 'Terminal: dark', queueLabel: 'Agents by priority: needs you, finished, working, idle', jobsTitle: 'Latest jobs', jobsN: '{0} done in 24h', jobNow: 'Working now', jobAgo: '{0} ago', jobTook: 'took {0}', jobsTile: '{0} jobs done in 24h', jobAsked: 'You asked', kOpen: 'open (3D)', kSound: 'sound', soundOn: 'Sound on', soundOff: 'Sound off', sounds: 'Sounds', kKeys: 'all shortcuts', kFind: 'find', pfOpen: 'Find an agent or action (Ctrl+K)', pfPlaceholder: 'Find an agent, space or action…', pfAgents: 'Agents', pfSpaces: 'Spaces', pfActions: 'Actions', pfNone: 'Nothing matches “{0}”', pfHint: '↑↓ move · Enter open · Esc close', pfFoldAll: 'Fold all spaces', pfUnfoldAll: 'Unfold all spaces', pfOnly: 'Show only: {0}', pfShowAll: 'Show all agents', pfGoSpace: 'Go to space', pfNeedsN: '{0} need you', pfNextNeeds: 'Next agent that needs you', auTitle: 'Automations', auSub: 'Automation · {0}', auWaiting: 'Waiting for you', auFailed: 'Last run failed', auRunning: 'Running', auOk: 'Last run OK', auFailedSeen: 'Failed (seen)', auOff: 'Turned off', auNone: 'No runs yet', auStale: 'Not reachable right now: last known state', auDown: 'Not reachable: {0}', auRuns: 'Last runs', auSeen: 'Mark as seen', auSeenDone: 'Marked as seen', auOpen: 'Open', auRoutines: 'Routines', auRoutine: 'Routine', auDraft: 'Draft ready to approve', auDraftHint: 'This run wrote a draft. Open Routines to read it, then Approve or Reject.', auRun_started: 'Running', auRun_ready: 'Draft ready', auRun_approved: 'Approved', auRun_rejected: 'Rejected', auRun_done: 'Done', auRun_failed: 'Failed', auOpenRun: 'Open this run in n8n', auWaitHint: 'This run is paused at a wait or approval step until someone continues it.', auErrorAt: 'Failed at “{0}”', auLoadFail: 'Could not read the runs.', auRun_success: 'OK', auRun_error: 'Failed', auRun_running: 'Running', auRun_waiting: 'Waiting', auRun_canceled: 'Canceled', auRun_crashed: 'Crashed', auRun_new: 'Starting', auRun_other: 'Other', pfAutomations: 'Automations', adm_automations: 'Automations', admD_automations: 'n8n workflows as cards on the Map', auAdmIntro: 'Connect an n8n instance. Each workflow with the tag below gets a card on the Map: running, waiting for you, or failed. ORCA only reads; it never changes or runs your workflows. The API key stays on this computer in automations.json (mode 600) and is only sent to that n8n.', auAdmKeyHelp: 'In n8n: Settings → n8n API → Create an API key.', auAdmName: 'Name', auAdmNamePh: 'Operations', auAdmUrl: 'n8n address', auAdmKey: 'API key', auAdmKeyKeep: 'Leave empty to keep the saved key ({0})', auAdmTag: 'Tag', auAdmTagHint: 'Only workflows with this tag get a card. Leave empty for all workflows.', auAdmAdd: 'Connect', auAdmSave: 'Save', auAdmTest: 'Test', auAdmEdit: 'Edit', auAdmCancel: 'Cancel', auAdmRemove: 'Remove', auAdmRemoveSure: 'Click again to remove', auAdmNone: 'No n8n connected yet.', auAdmOk: 'Connected · {0} workflows', auAdmChecking: 'Not checked yet', auAdmSaved: '{0} saved', auAdmRemoved: '{0} removed', auAdmNew: 'Connect n8n', e_automation_bad_key: 'n8n refused the API key.', e_automation_unreachable: 'Could not reach that address.', e_automation_timeout: 'n8n did not answer in time.', e_automation_not_n8n: 'That address did not answer like n8n.', e_automation_bad_url: 'Use an address like http://192.168.1.10:5678', e_automation_key_needed: 'Add the API key.', e_automation_bad_key_format: 'That API key has spaces or is too short.', e_automation_bad_name: 'Add a name.', e_automation_bad_tag: 'Tags use letters, numbers, spaces, - _ or . only.', e_automation_too_many: 'Up to 10 n8n instances.', e_automation_too_big: 'n8n sent more than ORCA reads at once.', kClose: 'close', qMore: '+{0}', qMoreTitle: '{0} more agents: open the Map', adm_shortcuts: 'Shortcuts', admD_shortcuts: 'One-key moves around ORCA', admShortcutsIntro: 'When you are not typing, one key moves you around ORCA. Press ? to open this list.', nobodyNeeds: 'Nobody needs you right now', views: 'View', mapView: 'Map', islandView: 'Islands (90s sim)', show: 'Show', shown: 'On screen!', focusKey: 'Show on desktop (D)', more: 'More: links, history, name, tags, move',
    // From the live panel: saved agents, workers, accounts, Admin, tools.
    usage: "Plan usage", usageTip: "Plan usage — {0}", agentTokens: "Session tokens: {0} input · {1} output", umSession: "5-hour session {0} %", umWeekly: "weekly {0} %", umStale: "(last reading)", notYours: "Not in your folders", sandboxOff: "Shell sandbox is off — ask Sam to enable it", pinTitle: "Defuse to open a shell", pinDefuse: "Defuse", pinSet: "Set a shell PIN", pinSetSub: "Pick a 4–8 digit PIN. You’ll enter it to open shells.", pinAskSub: "Enter your PIN to open shells for {0} min.", pinNew: "New PIN", pinSave: "Save PIN", pinWrong: "Wrong PIN — {0} left before it blows", pinBoom: "💥 Boom! Locked for {0}s", pinLocked: "Locked — wait {0}s", pinOk: "Defused — shells open for {0} min", pinUnlockedMsg: "Shells unlocked", pinShort: "PIN must be 4–8 digits", pinChange: "Change PIN", pinCurrent: "Current PIN", e_not_yours: "That agent isn’t in your folders.", e_no_pin: "Set a shell PIN first.", e_bad_pin: "Wrong PIN.", e_bomb: "Too many tries — locked briefly.", e_bad_pin_format: "PIN must be 4–8 digits.", kd_gemini: "Google · Gemini CLI", kd_ollama: "Local models on this computer (slow)", kindGemini: "Gemini", kindOllama: "Local (Ollama)", accTitle: "Accounts", accOpen: "Accounts", accIntro: "Run one kind of agent under several accounts. Claude and Codex: add an account, then sign it in once on this computer with the command shown. Google (Gemini and Antigravity): paste an API key from that Google account. Agents pick the account when they start.", accDefault: "Default login", accSignedIn: "Signed in", accNeedsSignIn: "Not signed in", accAdd: "Add account", accName: "Name", accNamePh: "e.g. the account’s email", accKind: "Agent", accRemove: "Remove", accRemoveSure: "Remove? Its login is deleted", accRename: "Rename", accSignIn: "Sign in: run this in a terminal on this computer", accCopy: "Copy", accCopied: "Command copied", accAdded: "{0} added — now sign it in", accRemoved: "{0} removed", accPick: "Account", accUnnamed: "unnamed", e_ollama_off: "Ollama isn’t running on this computer, or has no model that can use tools.", e_bad_account: "That account doesn’t belong to this agent kind any more. Pick another.", e_account_exists: "An account with that name already exists for this agent.", e_account_name: "Give the account a name.", e_account_in_use: "A saved agent uses this account. Change it first.", e_needs_key: "This account has no API key yet. Add it under Saved agents → Accounts.", e_needs_account: "Gemini needs an account with an API key. Add one under Saved agents → Accounts.", accGoogle: "Google key (Gemini + Antigravity)", accKey: "API key", accKeyPh: "Paste the key (AIza…)", accKeyHow: "Sign in to aistudio.google.com/apikey with this Google account, create a key and paste it here. ORCA keeps it on this computer and never shows it again.", accSetKey: "Replace key", accSaveKey: "Save key", accKeySaved: "Key saved for {0}", accKeyMissing: "No key yet",
    // From the live panel: saved agents, workers, accounts, Admin, tools.
    admSecHosted: "People and sign-in are managed by Operio in ORCA Host.", admSecFree: "One person, this computer: ORCA only answers on this machine. Anyone who can use it can drive your agents.", admToolsFreeWarn: "An MCP server you add runs with your own rights on this computer. Only add servers you trust.", 
  },
  es: {
    avatarChoose: 'Elegir avatar', agAvatarAuto: 'Automático', av_dev: 'Desarrollo', av_writer: 'Redacción', av_ops: 'Operaciones', av_research: 'Investigación', av_sales: 'Ventas', av_reception: 'Recepción',
    artifacts: 'ORCA Artifacts — reportes y tableros',
    journal: 'Bitácora — actividad y revisión diaria', journalN: 'Bitácora — {0} días por revisar',
    stop: 'Detener', stopHint: 'interrumpe el trabajo, el agente sigue', stopped: '{0} detenido', stopExited: '{0} detenido — y se cerró', stopStill: '{0} sigue trabajando — prueba Esc o ⌃C',
    endAgent: 'Terminar agente', endTitle: '¿Terminar {0}?', endConfirm: 'Terminar agente', ending: 'Terminando…', endChecking: 'Revisando qué se perdería…',
    endHint: 'Se le pide que salga y luego se cierra su panel. Su última salida queda guardada en la Bitácora. Su carpeta, archivos y worktree no se tocan.',
    endWorking: 'Está trabajando ahora — el trabajo se corta a la mitad.', endBlocked: 'Está esperando una respuesta.',
    endDirty: '{0} archivos cambiados sin commit en su carpeta (se quedan ahí).', endWorktree: 'El worktree {0} se queda — quítalo después con git worktree remove.',
    endLinked: 'Enlazado con {0}: se quitan los enlaces y reciben un aviso.', endLastWs: 'Es el último panel de {0}, así que ese espacio también se cierra.',
    endHolder: '{0} lo tiene — recibirá una alerta.', endMem: 'Libera cerca de {0} de memoria.', endRan: 'Lleva {0} corriendo.', endNothing: 'No se pierde nada más.',
    endedClean: '{0} terminado', endedForced: '{0} terminado — no salió solo, se cerró su panel', e_end_failed: 'No se pudo terminar. Revisa el escritorio.', e_not_final: 'El día aún no termina — revísalo mañana.',
    histTitle: 'Historial', histEmpty: 'Aún no hay nada registrado de este agente.', histOpen: 'Abrir en la Bitácora', histN: '{0} en 7 días',
    chatTeam: 'Chat del equipo', chatAgent: 'Chat sobre este agente', chatTeamTitle: 'Equipo', chatRoomSub: 'Todos en este ORCA',
    chatAgentSub: 'Comentarios sobre {0}', chatOpenAgent: 'Abrir agente', chatPlaceholder: 'Escribe — @ persona o agente',
    chatEmptyRoom: 'Aún no hay mensajes. Saluda al equipo.', chatEmptyAgent: 'Aún no hay comentarios sobre este agente.',
    chatEnded: 'Este agente terminó. Su conversación es solo de lectura.', chatDelete: 'Borrar', chatDeleted: 'mensaje borrado',
    chatYou: 'tú', chatYesterday: 'ayer', chatShort: '{0} chat', tChat: '{0} comentarios sin leer', chatMentioned: '{0} te mencionó',
    chatFollowOn: 'Alertas activas — toca para silenciar esta conversación', chatFollowOff: 'Alertas apagadas — toca para recibir alertas de esta conversación', chatRoomOn: 'Alertas de cada mensaje del equipo — toca para apagarlas', chatRoomOff: 'Alertas del equipo apagadas (las menciones sí te avisan) — toca para activarlas', chatNowOn: 'Recibirás alertas de esta conversación', chatNowOff: 'Alertas apagadas en esta conversación — las menciones sí te llegan', chatNeedBell: 'Primero activa las alertas: la campana de arriba.',
    chatPickAgent: 'agente — recibe tu mensaje como trabajo',
    chatAskQueued: 'En espera — {0} está ocupado', chatAskQueuedN: 'En espera — {0} está ocupado ({1} antes)', chatAskSent: 'Enviado a {0} — trabajando…', chatAskDone: '{0} respondió',
    chatAsk_gone: '{0} terminó antes de responder', chatAsk_expired: 'No enviado — {0} estuvo ocupado 2 horas', chatAsk_no_answer: '{0} no dejó respuesta en texto — mira su salida', chatAsk_send_failed: 'No se pudo enviar a {0}',
    chatAskNo_no_access: 'No puedes enviar trabajo a {0}.', chatAskNo_limit_person: 'No enviado a {0}: máximo 5 pedidos a agentes por hora.', chatAskNo_limit_agent: 'No enviado: {0} ya recibió 5 pedidos esta hora.', chatAskNo_queue_full: 'No enviado: {0} ya tiene 5 en espera.',
    chatTranslate: 'Traducir', chatTranslating: 'Traduciendo…', chatTranslated: 'Traducido del {0}', chatShowOriginal: 'Ver original', chatShowTranslation: 'Ver traducción', chatTrFailed: 'No se pudo traducir — inténtalo de nuevo', chatTrKey: 'Para traducir hace falta una clave de API de Anthropic válida (Acceso al modelo)',
    chatAutoTr: 'Traducir todo', chatAutoTrOn: 'Los mensajes en otros idiomas se traducen al español', chatAutoTrOff: 'Traducir automáticamente los mensajes en otros idiomas', langName_en: 'inglés', langName_es: 'español',
    agOpenBtn: 'Agentes guardados', agFromSaved: 'Arrancar un agente guardado', agTitle: 'Agentes guardados', agIntro: 'Un agente que configuras una vez: sus instrucciones, habilidades y herramientas. Arráncalo cuando quieras; Retomar sigue su última conversación. Corre una copia a la vez.', agPacks: 'Paquetes por industria', agPacksHint: 'Un equipo listo para un tipo de negocio: sus agentes, rutinas, plantillas y documentos de ejemplo. Las rutinas llegan apagadas.', agInstallPack: 'Instalar', agPackDone: 'Instalado', agPackIn: '{0} agentes · {1} rutinas (apagadas) · {2} plantillas', agPackInstalled: '{0} instalado: {1} agentes, {2} rutinas (apagadas). Archivos en {3}', agStarters: 'Agentes listos', agStartersHint: 'Agentes ya preparados para el trabajo diario de la oficina. Agrega uno y luego Arráncalo. Después puedes editarlo todo.', agAddStarter: 'Agregar', agStarterAdded: '{0} agregado. Toca Arrancar cuando lo necesites.', agStarterSkills: 'Habilidades: {0}', agNone: 'Aún no hay agentes guardados. Toca Nuevo o agrega un agente listo de abajo.', agNoneView: 'Aún no hay agentes guardados. Un admin puede crearlos.', agOff: 'Apagado', agOn: 'Activo', agWorking: 'Trabajando', agNeedsYou: 'Te necesita', agOpen: 'Abrir', agResume: 'Retomar', agSkillsN: '{0} habilidad(es)', agTool_default: 'Todas las herramientas', agType: 'Tipo', agTypeAgent: 'Agente (reutilizable)', agTypeWorker: 'Trabajador (una tarea y se cierra)', agMinutes: 'Tiempo máximo (minutos)', agSpawn: 'Puede pedir trabajadores', agSpawnNone: 'Aún no hay trabajadores configurados. Crea uno con Tipo = Trabajador.', agSpawnMax: 'Máximo a la vez', agWorkerMin: 'Trabajador · {0} min', agCanSpawn: 'pide: {0}', agWorkersN: '{0} trabajando', agWorkerIdle: 'Trabajador', agStartWorker: 'Iniciar trabajador', agTaskPh: 'La tarea, con todo lo que el trabajador necesita para hacerla solo', agNoLeadWorker: 'Reportar a mí (sin agente)', agReportTo: 'Reportar a {0}', agWorkerStarted: '{0} inició', agMinLeft: 'quedan {0} min', agSpawnAsk: '{0} pide un trabajador {1}', agSpawnOther: 'Esperando a quien lo tiene asignado', agApprove: 'Aprobar', agDecline: 'Rechazar', agDeclined: 'Rechazado', e_bad_task: 'Escribe la tarea primero (máx. 4000 caracteres).', e_worker_limit: 'Hay demasiados trabajadores activos. Espera a que termine uno.', e_lead_gone: 'El agente que lo pidió ya no está.', agTool_noedit: 'Sin edición', agTool_readonly: 'Solo lectura', agToolHint_default: 'Todo lo que el agente tiene normalmente.', agToolHint_noedit: 'Sin las herramientas Edit/Write. La terminal sigue activa, así que aún puede cambiar archivos por ahí.', agToolHint_readonly: 'Solo lee y busca. Sin terminal: no puede buscar en los documentos del negocio ni escribir a otros agentes.', agStarting: 'Arrancando {0}…', agStarted: '{0} está activo', agStartedBlocked: '{0} arrancó — primero pregunta algo', agDeleted: '{0} eliminado', agSaved: '{0} guardado', agModelDefault: 'Predeterminado', agLabel: 'Puesto', agLabelPh: 'p. ej. Líder de ventas', agKindNote: 'Este agente recibe sus instrucciones como primer mensaje. Las habilidades van listadas ahí; los límites de herramientas aplican solo a Claude.', agInstructions: 'Instrucciones', agInstructionsPh: 'Quién es este agente, qué hace, cómo escribe y qué no debe hacer nunca.', agSkills: 'Habilidades', agSkillsNone: 'Aún no hay habilidades instaladas. Agrégalas con el botón Habilidades.', agTools: 'Herramientas',
    e_bad_profile: 'Revisa los campos: nombre, agente, modelo, carpeta, instrucciones (máx. 8000 caracteres) y sitios permitidos (nombres como example.com).', e_profile_exists: 'Ya existe un agente guardado con ese nombre.', e_profile_running: 'Ese agente ya está activo: ábrelo o termínalo primero.', e_no_session: 'Aún no hay nada que retomar: arráncalo de nuevo.', e_stale: 'Alguien acaba de cambiar esto. Ciérralo y ábrelo otra vez.', e_too_many: 'Demasiados agentes guardados.', e_has_lead: 'Ese agente ya reporta a alguien. Quita ese enlace primero.', e_lead_has_lead: 'Un líder no puede reportar a nadie (máx. 2 niveles). Elige un agente que no reporte a nadie.', e_member_has_members: 'Otros agentes reportan a este, así que no puede reportar a nadie (máx. 2 niveles).', e_lead_missing: 'Ese líder ya no es un agente guardado.', e_has_members: 'Otros agentes guardados reportan a este. Cámbialos primero.', agReportsTo: 'Reporta a', agNoLead: 'Nadie', agLeadOf: 'Dirige a: {0}', agReportsHint: 'Cuando ambos están activos, ORCA los enlaza: el líder recibe los resultados de su equipo para pasarlos, y pueden escribirse.', agLeadsHint: '{0} reportan a este agente, así que no puede reportar a nadie (máx. 2 niveles).',
    adm_tools: 'Herramientas', admToolsIntro: 'Conecta agentes con otros sistemas mediante servidores MCP. Agrega un servidor una vez aquí y márcalo en un agente guardado (agentes Claude). Las claves van en Secretos: escribe ${NOMBRE} donde va una clave.', admToolLocal: 'Corre en este equipo', admToolReady: 'Listo', admToolMissing: 'Falta el secreto: {0}', admToolUsedBy: 'lo usa {0}', admToolNone: 'Aún no hay herramientas.', admToolAdd: 'Agregar un servidor MCP', admToolIdPh: 'id (p. ej. github)', admToolNamePh: 'Nombre visible', admToolCmdPh: 'Comando (p. ej. npx)', admToolArgsPh: 'Argumentos, uno por línea', admToolEnvPh: 'Entorno, uno por línea: NOMBRE=valor o NOMBRE=${SECRETO}', admToolHeadPh: 'Encabezados, uno por línea: Authorization: Bearer ${TOKEN}', admToolSecretHint: 'Nunca pegues una clave aquí: usa ${NOMBRE} y guarda NOMBRE en Secretos.', admSaved2: '{0} guardado', admSecrets: 'Secretos', admSecretsHave: 'Guardados: {0}. Los valores no se vuelven a mostrar.', admSecretsNone: 'Aún no hay secretos.', admSecretNamePh: 'NOMBRE', admSecretValPh: 'valor (vacío = borrar)', admSecretSaved: '{0} guardado', admSecretHow: 'Cada agente solo recibe los secretos de las herramientas que usa.', agMcp: 'Herramientas conectadas (MCP)', agMcpOnly: 'Solo estas (no las de siempre)', agMcpHint: 'Solo agentes Claude. ⚠ = falta un secreto (Administración → Herramientas).', agMcpNone: 'Aún no hay herramientas. Agrega servidores MCP en Administración → Herramientas.', admBrowser: 'Navegador web', admBrowserIntro: 'Permite que los agentes abran páginas web, las lean y tomen capturas con el Chrome de esta computadora, en su propio perfil (nunca tu navegador de todos los días, tus sesiones ni tus contraseñas). Solo lectura: sin clics, escritura ni formularios. Las páginas de esta computadora o de tu red se rechazan, y cada página abierta queda en el Diario. Dáselo a un agente guardado como cualquier herramienta.', admBrowserOn: 'Encendido (solo lectura)', admBrowserOff: 'Apagado', admBrowserBroken: 'Requiere atención: vuelve a encenderlo', admBrowserNoAgent: 'ningún agente guardado lo tiene aún', admBrowserInUse: 'abierto ahora', admBrowserTurnOn: 'Encender', admBrowserTurnOff: 'Apagar', admBrowserTurningOn: 'Encendiendo… (la primera vez, cerca de un minuto)', admBrowserTurningOff: 'Apagando…', admBrowserTest: 'Probar una página', admBrowserTesting: 'Abriendo la página…', agSites: 'Navegador web: sitios permitidos (opcional)', agSitesPh: 'Uno por línea, p. ej. example.com (incluye www.example.com). Vacío = cualquier sitio público.', e_bad_url: 'Escribe una dirección web que empiece con http:// o https://', e_bad_action: 'Acción desconocida.', e_builtin_tool: 'El Navegador web viene incluido: enciéndelo o apágalo en su propia tarjeta.', admBrowserForms: 'Permitir llenar formularios: los agentes pueden escribir y hacer clic, y cada clic, Enter o envío espera tu aprobación aquí. Nunca escriben datos de pago. Los agentes que inicies después del cambio reciben las nuevas herramientas.', admBrowserOnForms: 'Encendido (formularios)', braClick: 'quiere hacer clic en {0}', braKey: 'quiere presionar {0}', braDialog: 'quiere aceptar un aviso de la página', braSubmit: 'quiere enviar un formulario', braDiff: 'El agente lo llama «{0}»; en la página es {1}.', braUnverified: 'ORCA no pudo ubicar este elemento en la página: revisa la captura.', braFields: 'Datos llenados', braShotAlt: 'La página como la ve el agente', braApprove: 'Aprobar', braDecline: 'Rechazar', braApproved: 'Aprobado: el agente continúa', braDeclined: 'Rechazado: no se envió nada', e_gone: 'Esta solicitud ya no está esperando.', e_browser_off: 'Primero enciende el navegador web.', e_bad_tool: 'Revisa la herramienta: id, comando o URL https, y líneas NOMBRE=valor.', e_tool_in_use: 'Un agente guardado usa esta herramienta. Desmárcala ahí primero.', e_secret_missing: 'Una herramienta de este agente necesita un secreto que no está guardado (Administración → Herramientas).', e_bad_secret_name: 'Nombres de secreto: MAYÚSCULAS, dígitos y _ (no PATH ni HOME).', e_bad_secret: 'El valor debe ser de una línea.', 
    more: 'Más', mmGo: 'Ir a', mmJournal: 'Bitácora', mmView: 'Pantalla', mmTheme: 'Tema', mmNotify: 'Avisos', mmDark: 'Oscuro', mmLight: 'Claro', langLabel: 'Idioma', ctxNow: 'Contexto ahora', ctxTooltip: 'Contexto que se vuelve a enviar con el siguiente mensaje', compactNow: 'Compactar ahora', compacted: 'Contexto compactado · {0} antes', compactFailed: 'No se pudo compactar el contexto',
    adm_context: 'Contexto', admD_context: 'Compactación automática y ejecuciones recientes', ctxAdminIntro: 'Configura cuándo los agentes Claude inactivos compactan su contexto automáticamente.', ctxAuto: 'Compactar automáticamente los agentes Claude inactivos', ctxThreshold: 'Umbral de contexto (tokens)', ctxIdle: 'Minutos de inactividad antes de compactar', ctxTrigger_commit: 'Después de un nuevo commit de git', ctxTrigger_todos: 'Cuando todas las tareas estén completas', ctxTrigger_tests: 'Cuando las pruebas pasen después de fallar', ctxTrigger_phase: 'Al marcar una fase de ORCA', ctxMinTokensFixed: 'Los eventos requieren al menos 80.000 tokens de contexto.', ctxDebounceFixed: 'Deben pasar al menos 10 minutos entre compactaciones.', ctxFocusFixed: 'Enfoque fijo: Conservar decisiones, rutas de archivos, errores abiertos y el siguiente paso. Omitir intentos fallidos y resultados sin procesar de herramientas.', ctxPhaseHelpFixed: 'Un agente puede marcar una fase con: operio-orca-send phase <name>.', ctxTriggerRun_commit: 'Commit de git', ctxTriggerRun_todos: 'Tareas completas', ctxTriggerRun_tests: 'Pruebas recuperadas', ctxTriggerRun_phase: 'Marca de fase', ctxTriggerRun_threshold: 'Umbral de tokens', ctxLastRuns: 'Compactaciones recientes', ctxNoRuns: 'Aún no hay compactaciones.', ctxSave: 'Guardar ajustes de contexto', ctxSaved: 'Ajustes de contexto guardados', ctxRunAuto: 'Automática', ctxRunManual: 'Manual',
    back: 'Atrás', admOpen: 'Administración', adm_avatars: 'Avatares', admAvatarSet: 'Conjunto activo de avatares', admAvatarIntro: 'Elige qué conjunto instalado usa ORCA para los avatares de agentes. Los conjuntos adicionales se detectan en la carpeta de datos.', admAvatarSaved: 'Conjunto de avatares guardado', agAvatar: 'Avatar', admD_routines: 'Tareas programadas y borradores por aprobar', admD_templates: 'Mensajes listos para usar', admD_knowledge: 'Documentos del negocio que consultan', admD_skills: 'Saber hacer paso a paso', admD_tools: 'Conexiones y el navegador web', admD_accounts: 'Las cuentas con que corren los agentes', admD_agents: 'Agentes que configuras una vez y reusas', admD_people: 'Quién puede abrir ORCA', admOverviewIntro: 'Todo lo que configuras para tus agentes, en un solo lugar. Elige un área.', admG_setup: 'Ajustes', admG_work: 'Lo que usan los agentes', admG_team: 'Equipo', adm_keys: 'Claves de API', adm_routines: 'Rutinas', adm_accounts: 'Cuentas', adm_overview: 'Resumen', admTitle: 'Administración', adm_people: 'Personas y acceso', adm_agents: 'Agentes guardados', adm_skills: 'Habilidades', adm_knowledge: 'Conocimiento', adm_templates: 'Plantillas', adm_activity: 'Actividad', adm_security: 'Seguridad', admPeopleIntro: 'Quién puede abrir ORCA en este panel y qué puede hacer. Los admins ven y manejan todo. Los miembros solo trabajan con agentes en sus carpetas y sus terminales van en sandbox.', admAllowlist: 'Solo las personas de esta lista pueden abrir ORCA', admAllowOn: 'Activada: quien no esté en la lista no entra.', admAllowOff: 'Desactivada: cualquiera que llegue a este panel por la red privada entra. Actívala.', admLoginPh: 'su correo de acceso', admAdd: 'Agregar', admNamePh: 'Nombre', admRoleAdmin: 'Admin', admRoleMember: 'Miembro', admRemove: 'Quitar', admYou: 'tú', admFolders: 'Carpetas', admFoldersPh: 'Carpetas separadas por comas (p. ej. ~/Projects/cliente)', admRolesHint: 'Los cambios aplican al momento, sin reiniciar. Aquí no puedes quitarte como admin, así que no te quedas fuera.', admSaved: 'Personas y acceso guardado', admUnsaved: 'Guarda o cancela tus cambios primero', admDiscardConfirm: '¿Descartar los cambios sin guardar y salir?', admSaving: 'Guardando…', admAgentsIntro: '{0} agente(s) guardado(s), {1} cuenta(s) extra. Configura los agentes una vez (instrucciones, habilidades, herramientas) y las cuentas con las que corren.', admSkillsIntro: '{0} habilidad(es) instalada(s). Las habilidades enseñan a los agentes una tarea paso a paso.', admKnowledgeIntro: '{0} documento(s). Documentos del negocio que los agentes consultan antes de responder.', admTemplatesIntro: 'Las plantillas de la empresa se editan donde se usan: en el cuadro de mensaje de cualquier agente, abre Plantillas (tecla T) → Empresa.', admActivityIntro: 'Lo que hicieron personas y agentes, día por día, en la Bitácora.', admSecList: 'Lista de acceso', admSecSingle: 'Un solo usuario: sin lista, todos son admin', admSecOn: 'Activada · {0} personas', admSecOffN: 'Desactivada · {0} en la lista', admSecSandbox: 'Sandbox de terminal para miembros', admSecPin: 'Tu PIN de terminal está puesto', admSecPush: 'Teléfonos con alertas', admYes: 'Sí', admNo: 'No', e_bad_login: 'Eso no es un correo de acceso.', e_duplicate_login: 'Esa persona ya está en la lista.', e_bad_role: 'Elige Admin o Miembro.', e_bad_folder: 'Las carpetas deben estar dentro de tu carpeta personal.', e_need_admin: 'Con la lista activada, deja al menos un admin.', e_keep_yourself: 'Déjate en la lista como admin (para no quedarte fuera).',
    chatAnswerTook: 'respondió en {0}', chatSeeOutput: 'Ver salida completa', chatNoText: 'Terminó sin respuesta en texto.', chatAgentTag: 'agente', tplOpen: 'Plantillas de instrucciones', tplTitle: 'Plantillas de instrucciones', tplNew: 'Nueva', tplSearch: 'Buscar plantillas', tplName: 'Nombre', tplText: 'Texto', tplWho: 'Quién puede usarla', tplHint: 'Consejo: escribe {cliente} o {fecha} — al elegir la plantilla, el primer {…} queda seleccionado para que escribas encima.', tpl_personal: 'Mías', tpl_company: 'Empresa', tpl_operio: 'Biblioteca Operio', tplScopeMine: 'Solo yo', tplScopeCompany: 'Todos en este panel', tplUse: 'Usar', tplEdit: 'Editar', tplDelete: 'Borrar', tplDeleteSure: '¿Borrar?', tplYes: 'Sí, borrar', tplNone_personal: 'Aún no hay plantillas. Toca Nueva — o escribe primero una instrucción y Nueva la guarda.', tplNone_company: 'Aún no hay plantillas de la empresa.', tplNone_operio: 'Aún no hay nada de Operio.', tplNoMatch: 'Ninguna plantilla coincide.', tplSaved: 'Plantilla guardada', tplDeleted: 'Plantilla borrada', tplFilled: 'Plantilla añadida — edítala y envía', tplReadOnly: 'De Operio — solo lectura', skOpen: 'Habilidades', skTitle: 'Habilidades', skIntroLocal: 'Las habilidades enseñan a tus agentes una tarea, paso a paso. Instala una y tus agentes la usan cuando un pedido coincide. Solo leen y redactan — no se envía nada.', skIntroHosted: 'Las habilidades enseñan a tus agentes una tarea, paso a paso. Pide una y Operio la revisa y la instala para tu equipo.', skIntroHostedView: 'Habilidades que tus agentes pueden usar. Tu administrador puede pedir más a Operio.', skInstalled: 'Instalada v{0}', skRequested: 'Pedida — Operio la revisa', skRejected: 'No aprobada', skFailed: 'No se pudo instalar — Operio lo revisa', skAvailable: 'Disponible', skInstall: 'Instalar', skRemove: 'Quitar', skRequest: 'Pedir', skRequestAgain: 'Pedir de nuevo', skInstalledToast: '{0} instalada — tus agentes la usan desde su próxima tarea', skRemovedToast: '{0} quitada', skRequestedToast: 'Pedida — Operio la revisa', skNone: 'Aún no hay habilidades.', skNoneHosted: 'Operio aún no ha compartido habilidades con este panel.',
    kbOpen: 'Conocimiento', kbTitle: 'Conocimiento', kbIntro: 'Tus agentes buscan en estos documentos antes de responder sobre tu negocio, y dicen dónde lo leyeron.', kbIntroView: 'Tus agentes buscan en estos documentos antes de responder sobre tu negocio. Tu administrador los agrega y los quita.',
    kbStatus: '{0} documentos · {1} fragmentos', kbSemOn: 'Búsqueda por significado activa ({0})', kbSemFree: 'Búsqueda por palabras', kbSemNoKey: 'Búsqueda por palabras — agrega una clave de Voyage u OpenAI para buscar por significado', kbTry: 'Prueba una pregunta', kbTryPh: 'p. ej. ¿A qué hora cierran el sábado?', kbAsk: 'Buscar', kbSearching: 'Buscando…', kbNoHits: 'No se encontró nada — tus agentes lo dirán en vez de adivinar.',
    kbAdd: 'Agregar documentos', kbDrop: 'Suelta archivos aquí o toca para elegirlos', kbTypes: 'md, txt, csv, json, html, pdf · 5 MB cada uno', kbFolder: 'Carpeta (opcional)', kbFolderPh: 'p. ej. precios', kbNone: 'Aún no hay documentos. Agrega tu lista de precios, horarios, políticas o preguntas frecuentes.', kbRoot: 'Sin carpeta',
    kbIndexed: '{0} fragmentos', kbIndexed1: '1 fragmento', kbSkipped: 'No se puede buscar: {0}', kbRemove: 'Quitar', kbRemoveSure: '¿Quitar?', kbYes: 'Sí, quitar', kbAdded: '{0} agregado', kbRemoved: '{0} quitado', kbAdding: 'Agregando {0}…', kbTooBig: '{0} pesa más de 5 MB', kbBadType: '{0}: solo md, txt, csv, json, html o pdf',
    kbR_pdf: 'falta el lector de PDF en esta computadora (pdftotext)', kbR_large: 'más de 5 MB', kbR_type: 'tipo de archivo no compatible', kbR_text: 'no es un archivo de texto', kbR_scan: 'el PDF no tiene texto (¿escaneado?)', kbR_pdfbad: 'no se pudo leer el PDF', kbR_many: 'más de 2.000 documentos',
    kbE_bad_path: 'Ese nombre de archivo no se puede usar — solo letras, números, espacios, . _ -', kbE_bad_type: 'Solo archivos md, txt, csv, json, html o pdf', kbE_too_large: 'Ese archivo pesa más de 5 MB', kbE_too_long: 'Ese archivo pesa más de 5 MB', kbE_too_many_files: 'Ya hay 2.000 documentos — quita algunos primero', kbE_empty_file: 'Ese archivo está vacío', kbE_admins_only: 'Solo tus administradores pueden cambiar los documentos', kbE_empty_query: 'Escribe una pregunta primero', kbE_bad_collection: 'Ese nombre de carpeta no se puede usar', chatA2aTo: '→ {0}', chatA2aHand: '→ {0} · relevo',
    kbAcc: 'Agentes', kbAccAll: 'Todos los agentes', kbAccOnly: 'Solo {0}', kbAccTags: 'Etiquetas', kbAccNames: 'Agentes', kbAccNoTags: 'Aún no hay etiquetas — etiqueta a los agentes en sus tarjetas.', kbAccNoAgents: 'No hay agentes con nombre abiertos.', kbAccSaved: '{0}: {1}', kbAccEditOf: 'Quién busca en {0}',
    kbAccHint: 'Una carpeta puede limitarse a algunos agentes, por etiqueta o por nombre, para que cada agente busque solo lo que su trabajo necesita. Esto enfoca la búsqueda; no es un muro de seguridad — los agentes que corren con el mismo usuario podrían abrir los archivos directamente.',
    kbAs: 'Buscar como', kbAsPerson: 'Una persona (todas las carpetas)', kbAsAll: 'Como {0}: todas las carpetas', kbAsLeftOut: 'Como {0}: deja fuera {1}', kbE_bad_access: 'Esa lista de agentes o etiquetas no se puede usar', kbE_kb_denied: 'Ese agente no puede buscar en esa carpeta', kbE_no_such_agent: 'Ese agente ya no está — elige otro',
    e_slow_down: 'Demasiados mensajes — espera un momento.', e_too_long: 'Demasiado largo — máximo 2.000 caracteres.', e_too_late: 'Solo puedes borrar un mensaje en los primeros 5 minutos.', e_ended: 'Este agente terminó.',
    byOperio: 'por Operio', new: 'Nuevo', save: 'Guardar', close: 'Cerrar', send: 'Enviar', focus: 'Mostrar en el escritorio', clear: 'Quitar nombre',
    needsYou: 'Te necesita — responde con una tecla',
    placeholder: 'nombra este agente', unnamed: 'sin nombre', shell: 'terminal',
    kindClaude: 'Claude', kindShell: 'Terminal', kindHermes: 'Hermes', kindOpencode: 'opencode', kindAgy: 'Antigravity', kindCodex: 'Codex',
    openShell: 'Abrir terminal', newShell: 'Nueva terminal', shellTile: 'terminal', lockNow: 'Bloquear', termFoot: 'Refleja el panel — lo que escribes va directo a la terminal.', termOpen: 'Abrir terminal', 
    
    e_shell_locked: 'Primero confirma que quieres abrir una terminal.', e_confirm_needed: 'Primero confirma que quieres abrir una terminal.', e_not_ready: 'Ese borrador aún no está listo para aprobar.', e_bad_schedule: 'Ese horario no es una línea cron válida (5 campos).', shellConfirmTitle: '¿Abrir una terminal real?', shellConfirmSub: 'Una terminal escribe directo en esta computadora con tu usuario. Cualquiera que llegue a esta página puede usarla. Las terminales quedan abiertas {0} min después de confirmar.', shellConfirmGo: 'Abrir terminal', shellConfirmed: 'Terminales abiertas por {0} min', 
    memTitle: 'Memoria', memAgents: 'Agentes {0}', memMachine: 'Equipo {0} / {1}', memSwap: 'Swap {0} / {1}', memProcs: '{0} procesos', memSwapped: '+{0} en swap', memNone: 'sin medir', memEmpty: 'No hay agentes', memOpen: 'Abrir {0}',
    linksTitle: 'Enlaces', relWaitsOn: 'Depende de', relFeeds: 'Alimenta a', relTalk: 'Habla con', relReportsTo: 'Reporta a', relLeads: 'Dirige a', linkAdd: 'Enlazar', linkRemove: 'Quitar enlace con {0}', linkPick: 'Elige un agente', linkNone: 'Sin enlaces', linkAdded: 'Enlazado con {0}', linkRemoved: 'Enlace quitado', linksN: '{0} enlazados', tabTeam: 'Equipo', tabSettings: 'Ajustes', cardMore: 'Equipo, historial y ajustes', worksWith: 'Trabaja con', tagsTitle: 'Etiquetas', crewHint: 'Nombres que reutilizas. Los fijados salen primero al nombrar un agente.', histToday: 'Hoy', histYesterday: 'Ayer', linkNoOthers: 'Inicia otro agente para enlazarlo con este.', saysWaitsOn: 'Cuando {1} termine, tú decides si su resultado pasa a {0}.', saysFeeds: 'Cuando {0} termine, tú decides si su resultado pasa a {1}.', saysTalk: '{0} y {1} pueden enviarse mensajes.', saysReportsTo: '{1} dirige a {0}: puede darle trabajo, y tú puedes pasarle sus resultados.', saysLeads: '{0} dirige a {1}: puede darle trabajo, y tú puedes pasarle sus resultados.',
    linkHint: 'Nada pasa entre agentes sin tu OK.', linkNew: 'Agregar enlace', tabChat: 'Chat', chatNone: 'Este agente aún no tiene chat.', sideClose: 'Cerrar el panel lateral', rdSize: 'Tamaño del texto', rdSmaller: 'Texto más chico', rdBigger: 'Texto más grande',
    handTitle: '{0} terminó', handTo: '¿Pasar su resultado a {0}?', handNote: 'Nota para {0} (opcional)', handSend: 'Enviar a {0}', handDismiss: 'Ahora no', handSent: 'Pasado a {0}', handQueued: 'En cola para {0} — lo recibe al quedar libre', handBadge: 'Relevo', tHand: 'relevo', tWaits: 'espera a {0}', tMsgs: '{0} mensajes en 24 h',
    msgsTitle: 'Mensajes', msgNone: 'Sin mensajes', msgIntro: 'Nota de ORCA', msgHandoff: 'Relevo', msgQueued: 'en cola', msgFailed: 'no entregado', tTalk: '{0} ↔ {1} · {2} mensajes en 24 h · último hace {3}', tTalkQueued: ' · {0} en espera', tTalkOpen: 'Abrir los mensajes',
    e_link_exists: 'Esos dos ya están enlazados así.', e_link_cycle: 'Así se esperarían el uno al otro.', e_link_self: 'Elige otro agente.',
    memHint: 'RAM que usa cada agente, contando todo lo que inició (herramientas, servidores MCP, servidores de desarrollo). La memoria compartida se reparte, así que las filas suman el total de agentes. Se actualiza cada 15 s.',
    replyPlaceholder: 'Mensaje para este agente…', suggest: 'Nombrar “{0}”',
    st_working: 'trabajando', st_idle: 'inactivo', st_blocked: 'te necesita', st_done: 'terminado', st_unknown: 'iniciando',
    c_blocked: 'te necesitan', c_working: 'trabajando', c_idle: 'inactivos', all: 'Todos', unnamedOnly: 'Sin nombre', mineOnly: 'Míos', claimBtn: 'Tomar', claimYou: 'Tú', claimRelease: 'Soltar', claimTake: 'Tomar control', claimTakeSure: '¿Quitárselo a {0}?', claimTip: '{0} está en esto (desde hace {1}). Cualquiera puede actuar igual.', claimFree: 'Nadie lo lleva — toca para tomarlo', claimMine: 'Lo llevas tú — toca para soltarlo', claimedToast: 'Llevas {0}', releasedToast: 'Soltaste {0}', takenToast: '{1} tomó {0}', claimedBy: 'con {0}', claimMe: 'Tomarlo (yo)', claimTakeMe: 'Quitárselo (yo)', assignTo: 'Asignar a {0}', assignTeam: 'Asignar a {0} (todos)', teamAssigned: '{1} hizo de {0} una tarea de {2} — la llevan todos', assignedToast: '{0} ahora lo lleva {1}', assignedYou: '{1} te asignó {0}', reassigned: '{2} le dio {0} a {1}',
    tab: 'Pestaña {0}', none: 'Aún no hay agentes en el espacio de trabajo. Inicia uno con Nuevo.',
    offline: 'No se puede contactar ORCA — reintentando…', focused: '{0} está al frente en el escritorio', saved: 'Nombrado {0}',
    cleared: 'Nombre quitado', empty: '(aún sin salida)', sent: 'Enviado a {0}', keySent: '{0} enviado',
    armCtrlC: 'Toca ⌃C otra vez para detener {0}', addTag: '+ etiqueta', tagPrompt: 'etiqueta, etiqueta', removeTag: 'Quitar etiqueta {0}',
    newTitle: 'Iniciar un agente', name: 'Nombre', kind: 'Agente', folder: 'Carpeta', where: 'Dónde',
    rnTitle: 'Renombrar', rnWs: 'Espacio de trabajo', rnTab: 'Pestaña', rnSave: 'Guardar', rnSaving: 'Guardando…', rnHint: 'También cambia los nombres en el escritorio.', rnFor: 'Renombrar {0}', spCollapse: 'Contraer {0}', spExpand: 'Expandir {0}', spNeeds: '{0} te necesita', rnDone: 'Renombrado a {0}', e_not_admin: 'Solo un administrador puede renombrar espacios y pestañas.',
    orderSaved: 'Orden del mapa guardado', orderTip: 'Arrastra para reordenar el mapa',
    dndHint: 'Suéltalo sobre una tarjeta para ponerlo al lado, sobre una pestaña para añadirlo ahí, o:', dndNewTab: 'Pestaña nueva en {0}', dndNewWs: 'Espacio de trabajo nuevo', dndSwap: 'Intercambiar', dndRight: 'Derecha', dndBelow: 'Abajo', dndInto: 'Añadir aquí', dndSwapped: '{0} intercambiado con {1}',
    namePh: 'p. ej. facturas', loadingOut: 'Leyendo la conversación…', modelDefault: 'Predeterminado', modelDefaultHint: 'su modelo habitual',
    kd_claude: 'Anthropic · Claude Code', kd_hermes: 'Hermes Agent', kd_opencode: 'Código abierto · cualquier modelo', kd_agy: 'Google · Antigravity', kd_codex: 'OpenAI · Codex CLI', kd_shell: 'Terminal simple',
    md_fable: 'frontera', md_opus: 'trabajo profundo', md_sonnet: 'equilibrado', md_haiku: 'el más rápido',
    pk_kind: 'Agente', pk_model: 'Modelo', pk_folder: 'Carpeta', pk_place: 'Lugar', pk_task: 'Tarea', pk_last: 'Última respuesta', pk_jobs: 'Trabajos (24 h)', pk_ctx: 'Contexto', pk_with: 'Con', pk_open: 'Clic para abrir · arrastra para mover', pk_openScene: 'Clic para abrir', pk_shell: 'Terminal — clic para abrir, arrastra para mover',
    newTab: 'Pestaña nueva', inTab: 'Dividir en {0}', newHint: 'Abre un panel en el espacio de trabajo e inicia el agente ahí. Tarda hasta un minuto.',
    cancel: 'Cancelar', start: 'Iniciar', starting: 'Iniciando…', started: 'Iniciado {0}',
    startedBlocked: 'Iniciado {0} — primero pregunta algo. Contéstale en el panel.',
    alerts: 'Alertas al teléfono', alertsOn: 'Alertas activas — va una alerta de prueba', alertsOff: 'Alertas desactivadas en este dispositivo',
    alertsNeedHttps: 'Las alertas requieren la app instalada por HTTPS (por ejemplo con tailscale serve).', alertsDenied: 'Las notificaciones están bloqueadas para este sitio en el navegador.',
    llmKeys: 'Claves LLM', llmTitle: 'Claves LLM', llmIntro: 'Claves de API que usan tus agentes, guardadas en {0} (solo tu usuario) y cargadas para su siguiente ejecución. ¿Entras con suscripción? No hay nada que agregar aquí: inicia sesión en la terminal del propio agente.',
    llmNone: 'Sin claves', llmName: 'Nombre', llmValue: 'Valor', llmAdd: 'Agregar clave', llmRemove: 'Quitar', llmRemoveOf: 'Quitar {0}', llmSaved: 'Guardada {0} — pulsa Aplicar para que los agentes la reciban', llmRemoved: 'Quitada {0}',
    llmApply: 'Aplicar', llmApplying: 'Aplicando…', llmApplyHint: 'Aplicar reinicia el servicio de agentes para que reciban las claves. Cierra todos los paneles, así que espera a que ninguno esté trabajando o preguntándote.',
    llmApplied: 'Servicio de agentes reiniciado — los agentes que inicies desde ahora verán las claves', llmNotRunning: 'El servicio de agentes no está corriendo; las claves se cargan cuando arranque', llmNotManaged: 'ORCA no inició el servicio de agentes, así que no lo reinició. Reinícialo tú mismo.',
    llmBusy: 'Ahora no: {0} sigue trabajando o esperándote. Aplica cuando estén libres.', llmDemo: 'No disponible en la demo.',
    e_llm_bad_name: 'Nombre: mayúsculas, dígitos y _, empezando con letra (ANTHROPIC_API_KEY).', e_llm_empty: 'Pega primero la clave.', e_llm_bad_value: 'Ese valor tiene un carácter que no puede ir en llm.env (sin espacios ni comillas; una sola línea).',
    e_demo: 'No disponible en la demo.', e_apply_failed: 'El reinicio no terminó. Revisa el registro del servidor de ORCA',
    themeToggle: 'Claro / oscuro', agentsIn: '{0} agentes', paneOf: 'panel {0}',
    details: 'Detalles', asks: 'Pregunta: {0}', shellTabs: '{0} pestañas de terminal sin agente',
    k_enter: 'Enter', k_esc: 'Esc', 'k_ctrl+c': 'Ctrl C', k_up: 'Arriba', k_down: 'Abajo', k_tab: 'Tab',
    e_blocked: 'Está esperando una respuesta — contéstale primero con una tecla.',
    modelTitle: 'Modelo', modelSet: '{0} ahora usa {1}', modelWait: 'Podrás cambiarlo cuando termine de trabajar.', modelAsk: 'Contesta primero su pregunta y luego cámbialo.', modelUnknown: 'Aún no se eligió aquí — usa el modelo con el que inició.',
    e_busy: 'Está trabajando — cambia el modelo cuando termine.', e_no_models: 'Este tipo de agente no puede cambiar de modelo desde aquí.',
    e_gone: 'Ese agente ya no está — el mapa se actualiza en un momento.',
    e_question_gone: 'La pregunta cambió en pantalla — no se envió nada. Vuelve a mirar.',
    e_claimed_by_other: 'Otra persona lo lleva — usa Tomar control.',
    e_not_asking: 'Ya no está preguntando — no se envió nada.',
    ansOther: 'Otra…', ansOtherPh: 'Escribe tu respuesta', ansSend: 'Enviar', ansNext: 'Siguiente', ansKeys: 'Teclas', ansSure: '¿Seguro? {0}', ansSent: 'Respuesta enviada', ansOf: '{0} de {1}', ansMulti: 'Elige una o varias', ansBack: 'Atrás',
    e_tab_gone: 'Esa pestaña se cerró. Elige otro lugar.',
    e_stalled: 'El agente no empezó. Revisa la salida e inténtalo de nuevo.',
    e_timeout: 'El espacio de trabajo tardó demasiado. Inténtalo de nuevo.',
    e_workspace: 'El espacio de trabajo lo rechazó. Revisa la salida e inténtalo de nuevo.',
    e_unreachable: 'No se puede contactar el espacio de trabajo del escritorio. ¿Está abierto?',
    e_start_failed: 'No se abrió el nuevo panel. Inténtalo de nuevo o elige otra pestaña.',
    e_folder_outside: 'Elige una carpeta dentro de tu carpeta personal.',
    e_folder_missing: 'Esa carpeta no existe. Revisa la ruta.',
    e_not_folder: 'Esa ruta es un archivo, no una carpeta.',
    e_bad_kind: 'Elige un agente de la lista.',
    e_bad_name: 'Nombres: 1–40 letras, números, espacios o . _ : -',
    e_bad_agent_name: 'Nombres de agente: empieza con minúscula; luego minúsculas, dígitos, - o _ (máx. 32).',
    crewTitle: 'Nómbralo', crewMore: 'Nombres guardados', pin: 'Fijar {0} en el equipo', unpin: 'Quitar fijado de {0}', hideName: 'Quitar {0} de la lista',
    taken: '{0} ya está en uso', nameAsk: '¿nombre?', crewKey: 'Pulsa {0} para {1}', pinned: '{0} fijado', unpinned: '{0} sin fijar', hidden: '{0} quitado de la lista',
    tagSaved: 'Etiquetas guardadas', tagNoneYet: 'Aún no hay etiquetas — escribe una y pulsa Enter', tagNoMatch: 'Ninguna etiqueta coincide', tagNew: '+ nueva «{0}»', tagForget: 'Olvidar etiqueta {0} (no está en ningún agente)', tagForgotten: 'Olvidada {0}', tagDone: 'Listo', tagMax: 'Hasta 6 etiquetas por agente', tagUsedBy: 'en {0} agentes', e_tag_in_use: 'Esa etiqueta sigue en un agente.',
    e_bad_tags: 'Etiquetas: hasta 6, letras, números, _ o -, 20 caracteres cada una.',
    e_empty: 'Escribe un mensaje primero.', e_too_long: 'El mensaje es demasiado largo (máximo 4.000 caracteres).',
    e_generic: 'Algo salió mal. Inténtalo de nuevo.', e_title_required: 'Dale un nombre a la plantilla', e_body_required: 'La plantilla necesita texto', e_too_many: 'Demasiadas plantillas (máx. 200)', e_read_only: 'Las plantillas de Operio son de solo lectura', e_conflict: 'Ya hay una habilidad con ese nombre que no es de ORCA — no se tocó', e_not_ours: 'Esa habilidad no la instaló ORCA — no se tocó', e_bad_key: 'Ese nombre de habilidad no es válido', e_too_large: 'Esa habilidad es demasiado grande (máx. 256 KB)', e_too_many_files: 'Esa habilidad tiene demasiados archivos (máx. 20)', e_bad_path: 'Esa habilidad tiene un nombre de archivo que ORCA no puede usar', e_no_skill_md: 'Esa habilidad no tiene SKILL.md', e_bad_front_matter: 'SKILL.md necesita un nombre y una descripción al inicio',
    ws: 'Espacio {0}', move: 'Mover', moveTitle: 'Mover {0}', moveTo: 'A', moveNewTab: 'Pestaña nueva',
    moveBeside: 'Junto a {0}', moveNewWs: 'Espacio de trabajo nuevo', wsName: 'Nombre del espacio', moving: 'Moviendo…', moved: '{0} movido a {1}',
    moveHint: 'El agente sigue trabajando — solo cambia su lugar en el escritorio.',
    sleep: 'Dormir', sleeping: 'Durmiendo', sleepingFor: 'Durmiendo {0}', wake: 'Despertar', finish: 'Terminar', confirmFinish: '¿Confirmar cierre?',
    sleepNow: 'Dormir ahora', sleep15: '15 min', sleep60: '1 h', wakeIn: 'Despierta en {0}', waitingRoom: 'Sala de espera', shoreTitle: 'En la orilla — esperando un barco', sleepEmpty: 'No hay agentes durmiendo.',
    e_already_sleeping: 'Este agente ya está durmiendo.', e_not_sleeping: 'Este agente no está durmiendo.', e_bad_request: 'Elige un tiempo de 1 minuto a 24 horas.',
    moveLast: 'Es el último panel de {0}, así que {0} se cierra al moverlo.',
    e_same_place: 'Ya está ahí. Elige otro lugar.',
    e_ws_gone: 'Ese espacio de trabajo se cerró. Elige otro lugar.',
    e_move_failed: 'No se completó el movimiento. Revisa el escritorio e inténtalo de nuevo.',
    officeView: 'Vista oficina (8 bits)', kNew: 'nuevo', kNeeds: 'te necesita', kNext: 'siguiente', kPrev: 'anterior', kShow: 'mostrar', kReply: 'responder', kTpl: 'plantillas', kRename: 'renombrar', kMap: 'mapa', kOffice: 'oficina', kIslands: 'islas', kHolo: '3D', holoView: 'Mesa holo (3D)', zoom: 'Ampliar', zoomed: '¡Ampliado!', kZoom: 'ampliar en escritorio', zoomKey: 'Mostrar en el escritorio, ampliado (Z)', zoomedToast: '{0} al frente, ampliado', ctxWord: 'contexto', ctxLabel: 'Contexto usado: {0}%{1}', recapLabel: 'Resumen', recapNext: 'Siguiente', rdReader: 'Lectura', rdThinking: 'Pensando…', rdTokens: '{0} tokens', rdCtxOf: '{0} de {1}', rdTerm: 'Terminal', rdAnswerBelow: 'Responde con los botones de abajo.', rdPermission: 'Solicitud de permiso', ltLocked: 'La terminal en vivo necesita tu PIN.', ltUnlock: 'Desbloquear con PIN', rdYou: 'Tú', rdSteps: '{0} pasos', rdStep: 'Paso', viewClient: 'Vista simple', viewClientOn: 'Vista simple: solo lo que el negocio necesita', viewClientOff: 'Vista completa: detalles de los agentes visibles', rdFailed: '{0} fallaron', rdCompacted: 'Conversación anterior compactada', rdCopied: 'Copiado {0}', freshTag: 'Nuevo', freshAria: 'acaba de terminar', finHead: '{0} terminó', finTook: 'duró {0}', finOpen: 'Abrir', finDismiss: 'Descartar', finAll: 'Descartar todo', termLight: 'Terminal: claro', termDark: 'Terminal: oscuro', queueLabel: 'Agentes por prioridad: te necesita, terminado, trabajando, inactivo', jobsTitle: 'Últimos trabajos', jobsN: '{0} hechos en 24 h', jobNow: 'Trabajando ahora', jobAgo: 'hace {0}', jobTook: 'duró {0}', jobsTile: '{0} trabajos hechos en 24 h', jobAsked: 'Pediste', kOpen: 'abrir (3D)', kSound: 'sonido', soundOn: 'Sonido activado', soundOff: 'Sonido desactivado', sounds: 'Sonidos', kKeys: 'todos los atajos', kFind: 'buscar', pfOpen: 'Buscar un agente o una acción (Ctrl+K)', pfPlaceholder: 'Busca un agente, espacio o acción…', pfAgents: 'Agentes', pfSpaces: 'Espacios', pfActions: 'Acciones', pfNone: 'Nada coincide con «{0}»', pfHint: '↑↓ moverte · Enter abrir · Esc cerrar', pfFoldAll: 'Contraer todos los espacios', pfUnfoldAll: 'Expandir todos los espacios', pfOnly: 'Mostrar solo: {0}', pfShowAll: 'Mostrar todos los agentes', pfGoSpace: 'Ir al espacio', pfNeedsN: '{0} te necesitan', pfNextNeeds: 'Siguiente agente que te necesita', auTitle: 'Automatizaciones', auSub: 'Automatización · {0}', auWaiting: 'Esperando tu respuesta', auFailed: 'Falló la última ejecución', auRunning: 'En marcha', auOk: 'Última ejecución correcta', auFailedSeen: 'Falló (vista)', auOff: 'Apagada', auNone: 'Sin ejecuciones aún', auStale: 'Sin conexión ahora: último estado conocido', auDown: 'Sin conexión: {0}', auRuns: 'Últimas ejecuciones', auSeen: 'Marcar como vista', auSeenDone: 'Marcada como vista', auOpen: 'Abrir', auRoutines: 'Rutinas', auRoutine: 'Rutina', auDraft: 'Borrador listo para aprobar', auDraftHint: 'Esta ejecución escribió un borrador. Abre Rutinas para leerlo y luego Aprueba o Rechaza.', auRun_started: 'En curso', auRun_ready: 'Borrador listo', auRun_approved: 'Aprobado', auRun_rejected: 'Rechazado', auRun_done: 'Hecho', auRun_failed: 'Falló', auOpenRun: 'Abrir esta ejecución en n8n', auWaitHint: 'Esta ejecución está en pausa en un paso de espera o aprobación hasta que alguien la continúe.', auErrorAt: 'Falló en «{0}»', auLoadFail: 'No se pudieron leer las ejecuciones.', auRun_success: 'Correcta', auRun_error: 'Falló', auRun_running: 'En marcha', auRun_waiting: 'En espera', auRun_canceled: 'Cancelada', auRun_crashed: 'Se cayó', auRun_new: 'Iniciando', auRun_other: 'Otra', pfAutomations: 'Automatizaciones', adm_automations: 'Automatizaciones', admD_automations: 'Flujos de n8n como tarjetas en el Mapa', auAdmIntro: 'Conecta una instancia de n8n. Cada flujo con la etiqueta de abajo tiene su tarjeta en el Mapa: en marcha, esperando tu respuesta o con fallo. ORCA solo lee; nunca cambia ni ejecuta tus flujos. La clave API se queda en esta computadora, en automations.json (modo 600), y solo se envía a ese n8n.', auAdmKeyHelp: 'En n8n: Settings → n8n API → Create an API key.', auAdmName: 'Nombre', auAdmNamePh: 'Operaciones', auAdmUrl: 'Dirección de n8n', auAdmKey: 'Clave API', auAdmKeyKeep: 'Déjala vacía para conservar la clave guardada ({0})', auAdmTag: 'Etiqueta', auAdmTagHint: 'Solo los flujos con esta etiqueta tienen tarjeta. Déjala vacía para todos los flujos.', auAdmAdd: 'Conectar', auAdmSave: 'Guardar', auAdmTest: 'Probar', auAdmEdit: 'Editar', auAdmCancel: 'Cancelar', auAdmRemove: 'Quitar', auAdmRemoveSure: 'Haz clic otra vez para quitar', auAdmNone: 'Aún no hay n8n conectado.', auAdmOk: 'Conectado · {0} flujos', auAdmChecking: 'Sin comprobar aún', auAdmSaved: '{0} guardado', auAdmRemoved: '{0} quitado', auAdmNew: 'Conectar n8n', e_automation_bad_key: 'n8n rechazó la clave API.', e_automation_unreachable: 'No se pudo llegar a esa dirección.', e_automation_timeout: 'n8n no respondió a tiempo.', e_automation_not_n8n: 'Esa dirección no respondió como n8n.', e_automation_bad_url: 'Usa una dirección como http://192.168.1.10:5678', e_automation_key_needed: 'Agrega la clave API.', e_automation_bad_key_format: 'Esa clave API tiene espacios o es muy corta.', e_automation_bad_name: 'Agrega un nombre.', e_automation_bad_tag: 'Las etiquetas solo usan letras, números, espacios, - _ o .', e_automation_too_many: 'Hasta 10 instancias de n8n.', e_automation_too_big: 'n8n envió más de lo que ORCA lee de una vez.', kClose: 'cerrar', qMore: '+{0}', qMoreTitle: '{0} agentes más: abrir el Mapa', adm_shortcuts: 'Atajos', admD_shortcuts: 'Una tecla para moverte en ORCA', admShortcutsIntro: 'Cuando no estás escribiendo, una tecla te mueve por ORCA. Pulsa ? para abrir esta lista.', nobodyNeeds: 'Nadie te necesita ahora', views: 'Vista', mapView: 'Mapa', islandView: 'Islas (simulador de los 90)', show: 'Mostrar', shown: '¡En pantalla!', focusKey: 'Mostrar en el escritorio (D)', more: 'Más: enlaces, historial, nombre, etiquetas, mover',
    // From the live panel: saved agents, workers, accounts, Admin, tools.
    usage: "Uso del plan", usageTip: "Uso del plan — {0}", agentTokens: "Tokens de sesión: {0} entrada · {1} salida", umSession: "sesión de 5 horas {0} %", umWeekly: "semanal {0} %", umStale: "(última lectura)", notYours: "Fuera de tus carpetas", sandboxOff: "El sandbox de terminal está apagado — pídeselo a Sam", pinTitle: "Desactiva para abrir una terminal", pinDefuse: "Desactivar", pinSet: "Crea un PIN de terminal", pinSetSub: "Elige un PIN de 4 a 8 dígitos. Lo pedirás para abrir terminales.", pinAskSub: "Escribe tu PIN para abrir terminales por {0} min.", pinNew: "PIN nuevo", pinSave: "Guardar PIN", pinWrong: "PIN incorrecto — quedan {0} antes de estallar", pinBoom: "💥 ¡Boom! Bloqueado {0}s", pinLocked: "Bloqueado — espera {0}s", pinOk: "Desactivado — terminales por {0} min", pinUnlockedMsg: "Terminales desbloqueadas", pinShort: "El PIN debe tener 4–8 dígitos", pinChange: "Cambiar PIN", pinCurrent: "PIN actual", e_not_yours: "Ese agente no está en tus carpetas.", e_no_pin: "Primero crea un PIN de terminal.", e_bad_pin: "PIN incorrecto.", e_bomb: "Demasiados intentos — bloqueado un momento.", e_bad_pin_format: "El PIN debe tener 4–8 dígitos.", kd_gemini: "Google · Gemini CLI", kd_ollama: "Modelos locales en este equipo (lento)", kindGemini: "Gemini", kindOllama: "Local (Ollama)", accTitle: "Cuentas", accOpen: "Cuentas", accIntro: "Usa un tipo de agente con varias cuentas. Claude y Codex: agrega una cuenta y conéctala una vez en este equipo con el comando que aparece. Google (Gemini y Antigravity): pega una clave de API de esa cuenta de Google. Los agentes eligen la cuenta al arrancar.", accDefault: "Cuenta predeterminada", accSignedIn: "Conectada", accNeedsSignIn: "Sin conectar", accAdd: "Agregar cuenta", accName: "Nombre", accNamePh: "p. ej. el correo de la cuenta", accKind: "Agente", accRemove: "Quitar", accRemoveSure: "¿Quitar? Se borra su sesión", accRename: "Renombrar", accSignIn: "Conectar: ejecuta esto en una terminal de este equipo", accCopy: "Copiar", accCopied: "Comando copiado", accAdded: "{0} agregada: ahora conéctala", accRemoved: "{0} quitada", accPick: "Cuenta", accUnnamed: "sin nombre", e_ollama_off: "Ollama no está corriendo en este equipo o no tiene un modelo que use herramientas.", e_bad_account: "Esa cuenta ya no corresponde a este tipo de agente. Elige otra.", e_account_exists: "Ya existe una cuenta con ese nombre para este agente.", e_account_name: "Ponle un nombre a la cuenta.", e_account_in_use: "Un agente guardado usa esta cuenta. Cámbialo primero.", e_needs_key: "Esta cuenta aún no tiene clave de API. Agrégala en Agentes guardados → Cuentas.", e_needs_account: "Gemini necesita una cuenta con clave de API. Agrégala en Agentes guardados → Cuentas.", accGoogle: "Clave de Google (Gemini + Antigravity)", accKey: "Clave de API", accKeyPh: "Pega la clave (AIza…)", accKeyHow: "Entra a aistudio.google.com/apikey con esta cuenta de Google, crea una clave y pégala aquí. ORCA la guarda en este equipo y no la vuelve a mostrar.", accSetKey: "Cambiar clave", accSaveKey: "Guardar clave", accKeySaved: "Clave guardada para {0}", accKeyMissing: "Sin clave",
    // From the live panel: saved agents, workers, accounts, Admin, tools.
    admSecHosted: "Operio administra las personas y el acceso en ORCA Host.", admSecFree: "Una persona, este equipo: ORCA solo responde en esta máquina. Quien pueda usarla puede manejar tus agentes.", admToolsFreeWarn: "Un servidor MCP que agregues corre con tus propios permisos en este equipo. Agrega solo servidores de confianza.", 
  },
};
// Other languages: the pack loaded by lang-boot.js (missing strings fall back to English).
if (window.ORCA_I18N?.app) T[window.ORCA_I18N.lang] = { ...T.en, ...window.ORCA_I18N.app };
// Server errors arrive as short codes; this turns them into the visitor's language.
const errText = err => T[lang]['e_' + err.message] || T.en['e_' + err.message] || t('e_generic');
// Keys: drawn icons from the sprite where a symbol helps, words otherwise.
const KEY_ICONS = { enter: 'i-enter', up: 'i-up', down: 'i-down' };
const keyText = key => (/^\d$/.test(key) ? key : t('k_' + key));
// Operio v3 token hues for tags; brand orange stays for state and the primary action.
const TAG_COLORS = ['var(--color-blue)', 'var(--color-info)', 'var(--color-green)', 'var(--color-yellow)', 'var(--color-orange-strong)'];

const safeGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

let lang = safeGet('herdr-lang') || (navigator.language || 'en').slice(0, 2);
if (!T[lang]) lang = 'en';
let lastData = null; // first /api/agents answer; null = still loading (skeletons show)
let sleeping = [];
const finishArmed = new Map();
const optimisticSleepUntil = new Map();
let sleepPopoverPane = null;
const SLEEP_MOCK = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('sleepMock') === '1';
let mockSleeping = null;
let view = ['office', 'island', 'holo'].includes(safeGet('orca-view')) ? safeGet('orca-view') : 'map'; // map | office | island | holo
let offline = false;
let highlight = safeGet('orca-highlight') || 'all'; // all | blocked | working | idle | unnamed | tag:<x>
let agents = [];            // latest /api/agents
let me = null;              // who is looking: { id, name, initial, slot }
let people = [];            // everyone who can hold an agent
// Person colours by slot (Operio tokens, away from the status colours); ink = text on it.
const WHO_COLORS = [['var(--color-blue)', '#FFFFFF'], ['var(--color-yellow)', '#0A0A0A'], ['var(--color-info)', '#0A0A0A'], ['var(--text-primary)', 'var(--color-bg)']];
const whoColor = c => (c?.team ? [TEAM_BG, '#0A0A0A'] : WHO_COLORS[(c?.slot ?? 0) % WHO_COLORS.length]);
const isMine = a => !!(a?.claim && me && (a.claim.team || a.claim.id === me.id));
// The team claim (Operio) is everyone's: drawn in both people's colours.
const TEAM_BG = 'linear-gradient(90deg, var(--color-blue) 0 50%, var(--color-yellow) 50% 100%)';
let tabs = [];              // latest workspace layout
let workspaces = [];        // [{ id, number, label }]
let rdMeterShown = false;  // the Reader header shows the context meter (the ring beside it hides)
let byPane = new Map();     // pane -> agent
let tagSlots = {};
let tagLib = [];              // every saved tag: { tag, n (agents using it), last }
let access = { admin: true, folders: null, shell: { confirmed: false, unlockedUntil: 0, unlockMs: 900000 } };
let collapsedTabs = new Set((() => { try { return JSON.parse(safeGet('orca-collapsed') || '[]'); } catch { return []; } })()); // map spaces folded to their header (this browser)
function toggleCollapsed(id) { collapsedTabs.has(id) ? collapsedTabs.delete(id) : collapsedTabs.add(id); safeSet('orca-collapsed', JSON.stringify([...collapsedTabs])); renderMap(); fitMap(true); }
let mapOrder = [], orderPending = false; // the order of the tab boxes on the map (tab ids)
let chatCounts = { room: null, byPane: {} }; // team chat unread counts (chat.js)
let links = [], handoffs = [], msgCounts = {}, talk = []; // agent links (by pane), open hand-offs, message counts
let clockSkew = 0;          // server now - client now
let selected = null;        // pane id shown in the sheet
const dismissed = new Map(); // pane -> since; a "needs you" the user closed stays closed until it changes
const drafts = new Map();    // pane -> unsent reply
const lastStatus = new Map(); // pane -> status at the previous render
let meta = { tabs: [], workspaces: [], folders: [], kinds: ['claude'], keys: [], vapidKey: '' };
let pendingPane = decodeURIComponent(location.hash.slice(1)) || null;

const t = (key, ...args) => (T[lang][key] ?? T.en[key] ?? key).replace(/\{(\d)\}/g, (_, i) => args[i]);
const tagColor = tag => TAG_COLORS[(tagSlots[tag] ?? 0) % TAG_COLORS.length];
const statusText = s => t('st_' + (['working', 'idle', 'blocked', 'done'].includes(s) ? s : 'unknown'));
const label = a => a?.name || a?.pane || '';
const shortPane = id => (id || '').replace(/^w[A-Za-z0-9]+:p/, '');
const tabName = id => { const x = tabs.find(tb => tb.id === id); return x?.label || t('tab', x?.number ?? id.replace(/^w[A-Za-z0-9]+:t/, '')); };
const wsOf = tabId => (tabId || '').split(':')[0];
const wsName = (id, list = workspaces) => { const w = list.find(x => x.id === id); return w?.label || t('ws', w?.number ?? id.replace(/^w/, '')); };
// With more than one workspace, a tab is named with its workspace ("Operio / MCP").
const placeName = (tabId, wsList = workspaces) => (wsList.length > 1 ? `${wsName(wsOf(tabId), wsList)} / ` : '') + tabName(tabId);

function ago(since) {
  if (!since) return '';
  const s = Math.max(0, Math.round((Date.now() + clockSkew - since) / 1000));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  if (m < 60) return m + 'm';
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${String(m % 60).padStart(2, '0')}m` : Math.floor(h / 24) + 'd';
}

function dur(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return s + 's';
  const m = Math.floor(s / 60);
  if (m < 10) return s % 60 ? `${m}m ${s % 60}s` : m + 'm';
  return m < 60 ? m + 'm' : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}

function suggestName(title) {
  const words = (title || '').toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').split(/\s+/)
    .filter(w => w && !['the', 'a', 'an', 'and', 'for', 'of', 'to', 'claude', 'code', 'todo', 'step'].includes(w));
  return words.slice(0, 2).join('-').slice(0, 24);
}

// ─── API ──────────────────────────────────────────────────────────────────────
async function call(path, opts = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...opts });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || res.statusText);
  return body;
}
const post = (path, body = {}) => call(path, { method: 'POST', body: JSON.stringify(body) });

const activeToasts = [];
// Toasts live in the top layer (a manual popover), so they also show above an open dialog.
function toastHost() {
  const host = $('#toasts');
  if (host.showPopover) { try { if (host.matches(':popover-open')) host.hidePopover(); host.showPopover(); } catch { /* not supported */ } }
  return host;
}
function dismissToast(msg) { for (const item of [...activeToasts]) if (item.dataset.msg === msg) item.querySelector('.toast-close')?.click(); }
function toast(msg, isError = false, ms) {
  // The same message again (e.g. "offline" on every failed check) restarts its timer, never stacks.
  const same = activeToasts.find(item => item.dataset.msg === msg);
  if (same) { same.dispatchEvent(new Event('toast-restart')); toastHost(); return; }
  const host = toastHost();
  const duration = Number.isFinite(ms) && ms > 0 ? ms : (isError ? 6000 : 3000);
  const item = document.createElement('div');
  item.className = `toast${isError ? ' error' : ''}`;
  item.setAttribute('role', isError ? 'alert' : 'status');
  item.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  const message = document.createElement('span');
  message.className = 'toast-message';
  message.textContent = msg;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast-close';
  close.setAttribute('aria-label', t('close'));
  close.textContent = '×';
  const timer = document.createElement('span');
  timer.className = 'toast-timer';
  timer.setAttribute('aria-hidden', 'true');
  timer.append(document.createElement('i'));
  item.dataset.msg = msg;
  item.style.setProperty('--toast-duration', `${duration}ms`);
  item.append(message, close, timer);

  let remaining = duration;
  let startedAt = 0;
  let timeout;
  const pause = () => {
    if (!timeout) return;
    clearTimeout(timeout);
    timeout = null;
    remaining = Math.max(0, remaining - (Date.now() - startedAt));
    item.classList.add('paused');
  };
  const resume = () => {
    if (timeout || !item.isConnected) return;
    item.classList.remove('paused');
    startedAt = Date.now();
    timeout = setTimeout(remove, remaining);
  };
  const remove = () => {
    clearTimeout(timeout);
    timeout = null;
    const index = activeToasts.indexOf(item);
    if (index !== -1) activeToasts.splice(index, 1);
    item.remove();
  };
  item.addEventListener('pointerenter', pause);
  item.addEventListener('pointerleave', resume);
  item.addEventListener('pointerdown', pause);
  item.addEventListener('pointerup', resume);
  item.addEventListener('pointercancel', resume);
  close.addEventListener('click', remove);
  item.addEventListener('toast-restart', () => {
    clearTimeout(timeout); timeout = null; remaining = duration;
    const bar = timer.firstChild; bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    resume();
  });
  while (activeToasts.length >= 3) {
    const oldest = activeToasts[0];
    const dismiss = oldest.querySelector('.toast-close');
    dismiss?.click();
  }
  activeToasts.push(item);
  host.prepend(item); // toasts sit at the top: newest first
  resume();
}

// ─── Status bar: counts double as highlights; tags and Unnamed too ───────────
function setHighlight(v) {
  highlight = highlight === v ? 'all' : v;
  safeSet('orca-highlight', highlight);
  render();
}

function renderStatusBar() {
  const n = s => agents.filter(a => a.status === s).length;
  // Status counts, then the two quick filters (Mine, Unnamed) in the same row, with their numbers.
  const counts = [['blocked', n('blocked')], ['working', n('working')], ['idle', n('idle') + n('done')], ['mine', agents.filter(isMine).length], ['unnamed', agents.filter(a => !a.name).length]];
  const box = $('#counts');
  const key = counts.map(c => c.join(':')).join('|') + highlight + lang;
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.replaceChildren(...counts.map(([s, count]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `count ${s}` + (count ? '' : ' zero') + (s === 'mine' ? ' quick first-quick' : s === 'unnamed' ? ' quick' : '');
      b.setAttribute('aria-pressed', String(highlight === s));
      b.innerHTML = '<b></b><span></span>';
      b.querySelector('b').textContent = count;
      b.querySelector('span').textContent = s === 'mine' ? t('mineOnly') : s === 'unnamed' ? t('unnamedOnly') : t('c_' + s);
      b.addEventListener('click', () => {
        if (s === 'blocked' && count) {
          const first = agents.find(a => a.status === 'blocked');
          if (first) select(first.pane);
        }
        setHighlight(s);
      });
      return b;
    }));
  }

  const tags = [...new Set(agents.flatMap(a => a.tags))].sort();
  if (highlight.startsWith('tag:') && !tags.includes(highlight.slice(4))) highlight = 'all';
  const opts = tags.map(x => ['tag:' + x, '#' + x]);
  const fbox = $('#filters');
  const fkey = opts.map(o => o.join('=')).join('|') + highlight + tags.map(x => tagSlots[x]).join(',') + lang;
  if (fbox.dataset.key === fkey) return;
  fbox.dataset.key = fkey;
  fbox.replaceChildren(...opts.map(([v, text]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip small';
    b.textContent = text;
    b.setAttribute('aria-pressed', String(highlight === v));
    if (v.startsWith('tag:')) { b.classList.add('tagged'); b.style.setProperty('--tag', tagColor(v.slice(4))); }
    b.addEventListener('click', () => setHighlight(v));
    return b;
  }));
}

function matches(a) {
  if (highlight === 'all') return true;
  if (highlight === 'unnamed') return !a.name;
  if (highlight === 'mine') return isMine(a);
  if (highlight === 'idle') return a.status === 'idle' || a.status === 'done';
  if (highlight.startsWith('tag:')) return a.tags.includes(highlight.slice(4));
  return a.status === highlight;
}

async function compactContext(pane, button) {
  if (button) button.disabled = true;
  try {
    const r = await post(`/api/agents/${enc(pane)}/compact`, {});
    toast(t('compacted', new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(r.before || 0)));
    refresh();
  } catch (err) { toast(err.message === 'busy' ? t('e_busy') : err.message === 'not_claude' ? t('e_not_claude') : t('compactFailed'), true); }
  finally { if (button) button.disabled = false; }
}

// ─── Map ──────────────────────────────────────────────────────────────────────
const blocks = new Map(); // tab id -> block element
const tiles = new Map();  // pane id -> tile element
const ORBI_LOOKS = ['dev', 'writer', 'ops', 'research', 'sales', 'reception'];
function avatarSeed(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }
const avatarLook = a => typeof a?.avatar === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(a.avatar) ? a.avatar : ORBI_LOOKS[avatarSeed(a?.name || a?.pane || a?.id || '') % ORBI_LOOKS.length];
function avatarPose(a) { return a.status === 'working' || a.status === 'blocked' || a.status === 'done' || a.status === 'idle' ? a.status : 'unknown'; }
function avatarUrl(a, size = 128, tile = false) { return `/avatars/${a?.avatarSet || 'orbi'}/${avatarLook(a)}-${avatarPose(a)}${tile ? '-tile' : ''}-${tile ? Math.max(size, 128) : size}.webp`; }
const vacantRow = Object.assign(document.createElement('p'), { className: 'vacant-row' });

function tabGeometry(tab) {
  if (tab.area && tab.panes.length) return tab;
  // Layout unavailable: stack the tab's agents as equal rows.
  const own = agents.filter(a => a.tab === tab.id);
  return { ...tab, area: { width: 100, height: own.length * 10 || 10 }, panes: own.map((a, i) => ({ pane: a.pane, x: 0, y: i * 10, w: 100, h: 10, agent: a.agent })) };
}

function makeTile(pane) {
  const b = document.createElement('div');
  b.setAttribute('role', 'button'); b.tabIndex = 0;
  b.className = 'tile';
  b.dataset.pane = pane;
  b.innerHTML = '<span class="face"><img class="tile-avatar" alt="" width="64" height="64"><span class="tdots"></span><span class="tname"></span><span class="ttitle"></span><span class="tstat"><span class="tword"></span><span class="ttime"></span><span class="tjobs"></span><span class="tlinks"></span><span class="tile-context"></span></span><span class="tbar"></span><span class="tnew"></span><span class="tclaim"></span></span><span class="tile-sleeps"></span>';
  b.addEventListener('click', e => { if (e.target.closest('.tile-sleeps')) return; pick(pane); });
  b.addEventListener('keydown', e => { if (e.target !== b || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); pick(pane); });
  return b;
}

// Fit the whole map in the window: shrink the tile height cap until it fits (or hits a
// tappable floor). Runs when the layout's shape or the window changes, not on every poll.
// The per-tab --min-h floor wins over the cap, so a busy map scrolls instead of clipping.
const TILE_MIN_H = 88, TILE_MIN_W = 96;
let fitKey = '';
// A tab whose narrowest pane would be thinner than TILE_MIN_W in one grid column takes a full row.
function widenNarrow() {
  const cols = Math.max(1, getComputedStyle(mapEl).gridTemplateColumns.split(' ').length);
  const gap = parseFloat(getComputedStyle(mapEl).columnGap) || 0;
  const col = (mapEl.clientWidth - gap * (cols - 1)) / cols;
  for (const b of mapEl.children) {
    if (!b.classList.contains('tabblock') || b.classList.contains('wide')) { b.classList?.remove('roomy'); continue; }
    const w = parseFloat(b.dataset.minW || '1');
    b.classList.toggle('roomy', cols > 1 && w * (col - 18) < TILE_MIN_W);
  }
}
function fitMap(force) {
  if (view !== 'map' || mapEl.hidden || !mapEl.children.length) return;
  const key = [...mapEl.children].map(n => n.className + (n.querySelector?.('.panes')?.childElementCount ?? '')).join('|') + innerWidth + 'x' + innerHeight;
  if (!force && key === fitKey) return;
  widenNarrow();
  fitKey = [...mapEl.children].map(n => n.className + (n.querySelector?.('.panes')?.childElementCount ?? '')).join('|') + innerWidth + 'x' + innerHeight;
  const top = mapEl.getBoundingClientRect().top + window.scrollY;
  const avail = innerHeight - top - (isPhone() ? 12 : 20);
  let cap = 150;
  mapEl.style.setProperty('--pane-max', cap + 'px');
  for (let i = 0; i < 6 && mapEl.offsetHeight > avail && cap > 56; i++) {
    const over = mapEl.offsetHeight - avail;
    const rows = Math.max(1, mapEl.querySelectorAll('.panes').length / Math.max(1, getComputedStyle(mapEl).gridTemplateColumns.split(' ').length));
    cap = Math.max(56, Math.floor(cap - over / rows - 2));
    mapEl.style.setProperty('--pane-max', cap + 'px');
  }
}
let fitTimer;
addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(() => fitMap(true), 120); });

function sleepAge(since) {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(since || Date.now()).getTime()) / 60000));
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m`;
}
function wakeCountdown(wakeAt) {
  const sec = Math.max(0, Math.ceil((new Date(wakeAt).getTime() - Date.now()) / 1000));
  return sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.ceil(sec / 60)}m` : `${Math.floor(sec / 3600)}h ${Math.ceil(sec % 3600 / 60)}m`;
}
function makeSleepCard(agent) {
  const card = document.createElement('article'); card.className = 'sleep-card';
  const info = document.createElement('div'); info.className = 'sleep-info';
  const name = document.createElement('strong'); name.textContent = agent.name || agent.paneId;
  const role = document.createElement('span'); role.className = 'sleep-role'; role.textContent = agent.role || agent.agent || '';
  const age = document.createElement('span'); age.className = 'sleep-age'; age.textContent = t('sleepingFor', sleepAge(agent.sleepingSince));
  info.append(name, role, age);
  const actions = document.createElement('div'); actions.className = 'sleep-card-actions';
  if (agent.wakeAt) { const badge = document.createElement('span'); badge.className = 'wake-badge'; badge.textContent = t('wakeIn', wakeCountdown(agent.wakeAt)); actions.append(badge); }
  const wake = document.createElement('button'); wake.type = 'button'; wake.className = 'btn'; wake.textContent = t('wake'); wake.addEventListener('click', () => doWake(agent));
  const finish = document.createElement('button'); finish.type = 'button'; finish.className = 'btn danger';
  const armed = (finishArmed.get(agent.paneId) || 0) > Date.now();
  finish.textContent = armed ? t('confirmFinish') : t('finish');
  finish.addEventListener('click', () => {
    if (!armed) { finishArmed.set(agent.paneId, Date.now() + 4000); renderSleepingZones(); setTimeout(() => { if ((finishArmed.get(agent.paneId) || 0) <= Date.now()) { finishArmed.delete(agent.paneId); renderSleepingZones(); } }, 4050); return; }
    finishArmed.delete(agent.paneId); doFinish(agent);
  });
  actions.append(wake, finish); card.append(info, actions);
  return card;
}
function renderSleepZone(host) {
  host.hidden = sleeping.length === 0 || view !== 'map';
  if (!sleeping.length) return;
  const head = document.createElement('header'); head.className = 'sleep-zone-head';
  const h = document.createElement('h2'); h.textContent = t('sleeping');
  const count = document.createElement('span'); count.className = 'sleep-count'; count.textContent = sleeping.length;
  head.append(h, count);
  const list = document.createElement('div'); list.className = 'sleep-list';
  list.append(...sleeping.map(agent => makeSleepCard(agent)));
  host.replaceChildren(head, list);
}
function renderSleepPopover(host, viewName) {
  const item = view === viewName ? sleeping.find(a => a.paneId === sleepPopoverPane) : null;
  host.hidden = !item;
  if (!item) return;
  const head = document.createElement('header'); head.className = 'sleep-popover-head';
  const title = document.createElement('strong'); title.textContent = viewName === 'office' ? t('waitingRoom') : t('shoreTitle');
  const close = document.createElement('button'); close.type = 'button'; close.className = 'icon-btn'; close.textContent = '×'; close.setAttribute('aria-label', t('close'));
  close.addEventListener('click', () => { sleepPopoverPane = null; renderSleepingZones(); });
  head.append(title, close);
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', item.name || item.paneId);
  host.replaceChildren(head, makeSleepCard(item));
}
function renderSleepingZones() {
  renderSleepZone($('#map-sleeping'));
  renderSleepPopover($('#office-sleep-popover'), 'office');
  renderSleepPopover($('#island-sleep-popover'), 'island');
}
async function doSleep(pane, minutes) {
  const active = agents.find(a => a.pane === pane);
  if (!active || sleeping.some(a => a.paneId === pane)) return;
  const before = sleeping;
  const now = new Date();
  const item = { id: active.id, name: active.name, role: active.role || active.agent, paneId: pane, pid: active.pid, sleepingSince: now.toISOString(), wakeAt: minutes ? new Date(now.getTime() + minutes * 60000).toISOString() : null };
  sleeping = [...sleeping, item]; optimisticSleepUntil.set(pane, Date.now() + 5000); if (SLEEP_MOCK) mockSleeping = sleeping; agents = agents.filter(a => a.pane !== pane); byPane.delete(pane);
  render();
  try {
    if (SLEEP_MOCK) return;
    const result = await post(`/api/agents/${enc(pane)}/sleep`, minutes ? { wakeInMinutes: minutes } : {});
    sleeping = sleeping.map(a => a.paneId === pane ? result.agent : a); render(); refresh();
  } catch (err) { optimisticSleepUntil.delete(pane); sleeping = before; agents.push(active); byPane.set(pane, active); render(); toast(errText(err), true); }
}
async function doWake(agent) {
  const before = sleeping;
  sleeping = sleeping.filter(a => a.paneId !== agent.paneId); sleepPopoverPane = null; if (SLEEP_MOCK) mockSleeping = sleeping;
  const restored = agents.find(a => a.pane === agent.paneId) || { pane: agent.paneId, id: agent.id, name: agent.name, agent: agent.role, state: 'active', status: 'idle', tags: [] };
  agents.push(restored); byPane.set(restored.pane, restored); render();
  try { if (!SLEEP_MOCK) await post(`/api/agents/${enc(agent.paneId)}/wake`); refresh(); }
  catch (err) { sleeping = before; if (SLEEP_MOCK) mockSleeping = sleeping; agents = agents.filter(a => a.pane !== agent.paneId); byPane.delete(agent.paneId); render(); toast(errText(err), true); }
}
async function doFinish(agent) {
  const before = sleeping;
  sleeping = sleeping.filter(a => a.paneId !== agent.paneId); sleepPopoverPane = null; if (SLEEP_MOCK) mockSleeping = sleeping; render();
  try { if (!SLEEP_MOCK) await post(`/api/agents/${enc(agent.paneId)}/finish`); refresh(); }
  catch (err) { sleeping = before; if (SLEEP_MOCK) mockSleeping = sleeping; render(); toast(errText(err), true); }
}

function renderMap() {
  if (!lastData) return; // the skeleton in #map stays until the first answer
  mapEl.removeAttribute('aria-busy');
  // Tabs with agents first (workspace order), shell-only tabs after.
  const hasAgents = tb => tb.panes.some(p => byPane.has(p.pane)) || agents.some(a => a.tab === tb.id);
  const base = [...tabs].sort((a, b) => (hasAgents(b) - hasAgents(a)) || ((a.number ?? 0) - (b.number ?? 0)));
  // The saved map order wins; tabs it doesn't know yet follow in the default order.
  const pos = new Map(mapOrder.map((id, i) => [id, i]));
  const rank = (tb, i) => (pos.has(tb.id) ? pos.get(tb.id) : 1e6 + i);
  const order = base.map((tb, i) => [tb, rank(tb, i)]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
  const frag = [];
  const vacant = [];
  for (const raw of order) {
    const tab = tabGeometry(raw);
    const agentPanes = tab.panes.filter(p => byPane.has(p.pane));
    let block = blocks.get(tab.id);
    if (!block) {
      block = document.createElement('section');
      block.className = 'tabblock';
      block.innerHTML = '<h2 class="tabhead"><button type="button" class="tcollapse" aria-expanded="true"><svg class="ic tchev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="tlabel"></span></button><span class="tmini"></span><button type="button" class="trename" hidden><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg></button><span class="tcount"></span></h2><div class="panes"></div>';
      const tabId = tab.id;
      block.querySelector('.trename').addEventListener('click', e => { e.stopPropagation(); openRename(tabId); });
      block.querySelector('.tcollapse').addEventListener('click', e => { e.stopPropagation(); if (bdragJustEnded) return; toggleCollapsed(tabId); });
      blocks.set(tab.id, block);
    }
    block.dataset.tab = tab.id;
    block.querySelector('.tabhead').title = access.admin ? t('orderTip') : '';
    block.classList.toggle('wide', tab.panes.length >= 3 && agentPanes.length > 0);
    block.classList.toggle('vacant', agentPanes.length === 0);
    block.querySelector('.tlabel').textContent = placeName(tab.id);
    // Collapsed: only the header, with a small face per agent (red ring = needs you).
    const folded = collapsedTabs.has(tab.id);
    block.classList.toggle('collapsed', folded);
    const cb = block.querySelector('.tcollapse');
    cb.setAttribute('aria-expanded', String(!folded));
    cb.title = t(folded ? 'spExpand' : 'spCollapse', placeName(tab.id)); cb.setAttribute('aria-label', cb.title);
    const mini = block.querySelector('.tmini');
    if (folded) {
      const faces = agentPanes.map(p => byPane.get(p.pane)).filter(Boolean)
        .sort((x, y) => ({ blocked: 0, working: 1, done: 2, idle: 3 }[x.status] ?? 4) - ({ blocked: 0, working: 1, done: 2, idle: 3 }[y.status] ?? 4));
      const key = faces.map(a => a.pane + a.status + avatarLook(a) + (a.name || '')).join('|');
      if (mini.dataset.key !== key) {
        mini.dataset.key = key;
        mini.replaceChildren(...faces.slice(0, 6).map(a => {
          const f = document.createElement('button'); f.type = 'button'; f.className = 'tmface ' + a.status;
          const shown = a.name || suggestName(a.title) || t('unnamed');
          f.title = `${shown} · ${statusText(a.status)}`; f.setAttribute('aria-label', f.title);
          const img = document.createElement('img'); img.alt = ''; img.width = 24; img.height = 24; img.src = avatarUrl(a, 64); img.onerror = () => { img.hidden = true; };
          f.append(img);
          f.addEventListener('click', e => { e.stopPropagation(); pick(a.pane); });
          return f;
        }));
      }
      const needs = faces.filter(a => a.status === 'blocked').length;
      block.classList.toggle('needs', needs > 0);
      block.querySelector('.tcount').title = needs ? t('spNeeds', needs) : t('agentsIn', agentPanes.length);
    } else if (mini.childElementCount) { mini.replaceChildren(); mini.dataset.key = ''; block.classList.remove('needs'); }
    const rb = block.querySelector('.trename');
    rb.hidden = !access.admin;
    rb.title = t('rnFor', placeName(tab.id)); rb.setAttribute('aria-label', rb.title);
    block.querySelector('.tcount').textContent = agentPanes.length;
    if (!folded) block.querySelector('.tcount').title = t('agentsIn', agentPanes.length);
    const panesEl = block.querySelector('.panes');
    // Terminal cells are about twice as tall as wide; keep the tab's real proportions.
    panesEl.style.setProperty('--ar', (tab.area.width / (tab.area.height * 2.1)).toFixed(3));
    // Floor: the shortest pane still gets TILE_MIN_H px, so its name and status always show.
    // The narrowest pane's share is kept for fitMap, which gives the tab a full row when needed.
    const minH = Math.min(...tab.panes.map(p => p.h / tab.area.height));
    const minW = Math.min(...tab.panes.map(p => p.w / tab.area.width));
    panesEl.style.setProperty('--min-h', Math.ceil(TILE_MIN_H / Math.max(0.05, minH)) + 'px');
    block.dataset.minW = minW.toFixed(3);

    const kids = [];
    const priority = p => ({ blocked: 0, working: 1, fresh: 2, idle: 3, done: 4, unknown: 5 }[byPane.get(p.pane)?.status] ?? 6);
    const awake = tab.panes.filter(p => !sleeping.some(s => s.paneId === p.pane))
      .sort((p, q) => (byPane.has(q.pane) - byPane.has(p.pane)) || (isPhone() ? priority(p) - priority(q) : 0) || (p.y - q.y) || (p.x - q.x));
    for (const p of awake) {
      const a = byPane.get(p.pane);
      let el = tiles.get(p.pane);
      if (a) {
        if (!el || !el.classList.contains('tile') || el.classList.contains('empty')) { el = makeTile(p.pane); tiles.set(p.pane, el); }
        updateTile(el, a);
      } else {
        // A shell pane: a button that opens its terminal (mirror).
        if (!el || el.tagName !== 'BUTTON' || !el.classList.contains('empty')) {
          el = document.createElement('button');
          el.type = 'button';
          el.className = 'tile empty';
          el.dataset.pane = p.pane;
          el.innerHTML = '<span class="face"><span class="tname"></span><span class="tstat"><span class="tword"></span></span></span>';
          el.addEventListener('click', () => openTerminal(p.pane));
          tiles.set(p.pane, el);
        }
        el.querySelector('.tname').textContent = t('shellTile');
        el.querySelector('.tword').textContent = t('openShell');
        el.setAttribute('aria-label', `${t('shellTile')} · ${p.cwd || ''}`);
      }
      Object.assign(el.style, {
        left: (p.x / tab.area.width * 100) + '%', top: (p.y / tab.area.height * 100) + '%',
        width: (p.w / tab.area.width * 100) + '%', height: (p.h / tab.area.height * 100) + '%',
      });
      kids.push(el);
    }
    const cur = [...panesEl.children];
    if (kids.length !== cur.length || kids.some((n, i) => n !== cur[i])) panesEl.replaceChildren(...kids);
    // Agent tabs first; shell-only tabs (now that shells are interactive) follow, marked quiet.
    block.classList.toggle('shell-only', agentPanes.length === 0);
    frag.push(block);
  }
  for (const id of tiles.keys()) if (!tabs.some(tb => tb.panes.some(p => p.pane === id)) && !byPane.has(id)) tiles.delete(id);

  if (!frag.length) {
    const p = document.createElement('p');
    p.className = 'empty-state';
    p.textContent = t('none');
    mapEl.replaceChildren(p);
    return;
  }
  const cur = [...mapEl.children];
  if (frag.length !== cur.length || frag.some((n, i) => n !== cur[i])) mapEl.replaceChildren(...frag);
  fitMap();
}

// Names break only after - _ . : (never mid-word).
function setBreakable(node, text) {
  if (node.dataset.text === text) return;
  node.dataset.text = text;
  const parts = text.split(/(?<=[-_.:])/);
  node.replaceChildren(...parts.flatMap((part, i) => (i ? [document.createElement('wbr'), part] : [part])));
}

function updateTile(el, a) {
  const prevStatus = lastStatus.get(a.pane);
  el.className = `tile ${a.status}` + (a.name ? '' : ' unnamed') + (selected === a.pane ? ' selected' : '') + (matches(a) ? '' : ' dim') + (el.classList.contains('changed') ? ' changed' : '') + dndCls(a.pane);
  if (prevStatus && prevStatus !== a.status) {
    el.classList.add('changed');
    setTimeout(() => el.classList.remove('changed'), 1400);
  }
  lastStatus.set(a.pane, a.status);
  const shown = a.name || suggestName(a.title) || t('unnamed');
  el.setAttribute('aria-label', `${shown}, ${statusText(a.status)}`);
  setBreakable(el.querySelector('.tname'), shown);
  const faceImg = el.querySelector('.tile-avatar'), faceSrc = avatarUrl(a, 64, true);
  if (faceImg && faceImg.dataset.src !== faceSrc) { faceImg.dataset.src = faceSrc; faceImg.hidden = false; faceImg.onerror = () => { faceImg.hidden = true; }; faceImg.src = faceSrc; }
  el.classList.toggle('solid-name', !/[-_.: ]/.test(shown)); // no break point: ellipsis when it can't fit
  if (!a.name) el.dataset.ask = t('nameAsk'); else delete el.dataset.ask;
  const fresh = showFresh(a);
  el.classList.toggle('fresh', fresh);
  // Claim ribbon: who is on it (name; initial on small tiles).
  const cl = el.querySelector('.tclaim');
  el.classList.toggle('claimed', !!a.claim);
  if (a.claim) {
    const [bg, ink] = whoColor(a.claim);
    cl.textContent = a.claim.name; cl.dataset.initial = a.claim.initial;
    el.style.setProperty('--who', bg); el.style.setProperty('--who-ink', ink);
    el.style.setProperty('--who-line', a.claim.team ? 'var(--color-yellow)' : bg);
  } else cl.textContent = '';
  el.querySelector('.tnew').textContent = fresh ? t('freshTag') + ' ✓' : '';
  // Fresh: big tiles show what it just did instead of the tab title.
  const reply = fresh && a.jobs?.said;
  el.querySelector('.ttitle').textContent = reply ? '✓ ' + reply : a.title || '';
  el.querySelector('.ttitle').classList.toggle('reply', !!reply);
  const time = ago(a.since);
  el.querySelector('.tword').textContent = statusText(a.status);
  el.querySelector('.ttime').textContent = time ? ' · ' + time : '';
  const jn = a.jobs?.n || 0;
  el.querySelector('.tjobs').textContent = jn ? '✓' + jn : '';
  const lb = tileLinkBadge(a);
  el.querySelector('.tlinks').textContent = lb.text;
  const contextChip = el.querySelector('.tile-context');
  const tokens = Number.isFinite(a.context?.tokens) ? a.context.tokens : null;
  contextChip.textContent = tokens == null ? '' : `ctx ${new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(tokens)}`;
  contextChip.title = tokens == null ? '' : t('ctxTooltip');
  contextChip.hidden = tokens == null;
  el.classList.toggle('handoff', lb.hand);
  // Working: a solid bar grows with elapsed time (full at 30 min).
  const elapsed = a.since ? (Date.now() + clockSkew - a.since) / 1800000 : 0;
  el.style.setProperty('--elapsed', Math.max(0.12, Math.min(1, elapsed)).toFixed(3));
  el.classList.toggle('timed', !!a.since); // unknown start: no bar (never imply 'just started')
  const quick = el.querySelector('.tile-sleeps');
  if (quick && !quick.dataset.ready) {
    quick.dataset.ready = '1';
    for (const [minutes, key] of [[0, 'sleepNow'], [15, 'sleep15'], [60, 'sleep60']]) {
      const b = document.createElement('span'); b.setAttribute('role', 'button'); b.tabIndex = 0; b.dataset.minutes = minutes;
      b.addEventListener('pointerdown', e => e.stopPropagation());
      b.addEventListener('click', e => { e.stopPropagation(); doSleep(a.pane, minutes); });
      b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); doSleep(a.pane, minutes); } });
      quick.append(b);
    }
    const compact = document.createElement('button'); compact.type = 'button'; compact.className = 'tile-compact';
    compact.addEventListener('pointerdown', e => e.stopPropagation());
    compact.addEventListener('click', e => { e.stopPropagation(); compactContext(a.pane, compact); });
    quick.append(compact);
  }
  quick?.querySelectorAll('[data-minutes]').forEach(b => { b.textContent = t(Number(b.dataset.minutes) === 0 ? 'sleepNow' : Number(b.dataset.minutes) === 15 ? 'sleep15' : 'sleep60'); b.setAttribute('aria-label', `${t('sleep')} · ${b.textContent}`); });
  const compactButton = quick?.querySelector('.tile-compact');
  if (compactButton) { compactButton.textContent = t('compactNow'); compactButton.hidden = a.agent !== 'claude' || !(access.admin || isMine(a)); compactButton.disabled = ['working', 'blocked'].includes(a.status); compactButton.title = compactButton.disabled ? statusText(a.status) : t('ctxTooltip'); }
  const dots = el.querySelector('.tdots');
  const dkey = a.tags.map(x => x + (tagSlots[x] ?? '')).join(',');
  if (dots.dataset.key !== dkey) {
    dots.dataset.key = dkey;
    dots.replaceChildren(...a.tags.slice(0, 3).map(x => { const d = document.createElement('i'); d.style.setProperty('--tag', tagColor(x)); return d; }));
  }
  el.setAttribute('aria-label', `${label(a)} — ${statusText(a.status)}${a.claim ? ' — ' + t('claimedBy', a.claim.name) : ''}${fresh ? ' — ' + t('freshAria') : ''}${a.title ? ' — ' + a.title : ''}${jn ? ' — ' + t('jobsTile', jn) : ''}${lb.aria}`);
  el.setAttribute('aria-pressed', String(selected === a.pane));
}

function paintLookButton(a) {
  const b = $('#sheet-look'); if (!b) return;
  if (!a) { b.hidden = true; return; }
  let img = b.querySelector('img');
  if (!img) { img = document.createElement('img'); img.alt = ''; img.width = 40; img.height = 40; b.append(img); }
  const src = avatarUrl({ ...a, status: 'idle' }, 64);
  if (img.dataset.src !== src) {
    b.hidden = true;
    img.dataset.src = src;
    img.onload = () => { b.hidden = false; };
    img.onerror = () => { b.hidden = true; };
    img.src = src;
  } else if (img.complete && img.naturalWidth) b.hidden = false;
}
$('#sheet-look')?.addEventListener('click', async () => {
  const a = byPane.get(selected), pop = $('#look-pop'); if (!a || !pop) return;
  if (!pop.hidden) { pop.hidden = true; return; }
  let looks = ORBI_LOOKS;
  try { const info = await call('/api/avatars'); looks = info.sets.find(s => s.id === info.active)?.looks || ORBI_LOOKS; } catch { /* built-in picker remains available */ }
  pop.replaceChildren(...['', ...looks].map(look => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'look-option';
    const img = document.createElement('img'); img.alt = ''; img.src = avatarUrl({ avatar: look, avatarSet: a.avatarSet, name: a.name || a.pane, status: 'idle' }, 64);
    const named = look ? t('av_' + look) : t('agAvatarAuto');
    const label = document.createElement('span'); label.textContent = look && named === 'av_' + look ? look : named;
    b.append(img, label); b.addEventListener('click', async () => {
      const before = a.avatar; a.avatar = look; pop.hidden = true; render();
      try { const r = await post(`/api/agents/${enc(a.pane)}/avatar`, { avatar: look }); a.avatar = r.avatar || ''; render(); }
      catch (e) { a.avatar = before; render(); toast(errText(e), true); }
    }); return b;
  }));
  pop.hidden = false;
});

// ─── Sheet ────────────────────────────────────────────────────────────────────
const nameInput = $('#sheet-name');
const saveBtn = $('#name-form .save');
const promptEl = $('#prompt');
const outEl = $('#sheet-output');

// Fresh = finished a job nobody has opened yet. Opening the agent clears it everywhere.
const showFresh = a => !!a?.fresh && a.status !== 'working' && a.status !== 'blocked' && selected !== a.pane;
function markSeen(pane) {
  const a = byPane.get(pane);
  if (!a?.fresh) return;
  a.fresh = false; a.showFresh = false;
  post(`/api/agents/${enc(pane)}/seen`).catch(() => {});
}

function select(pane) {
  markSeen(pane);
  if (selected && selected !== pane) drafts.set(selected, promptEl.value);
  const changed = selected !== pane;
  if (changed || !sheetOpen) outToBottom();
  selected = pane;
  if (changed) {
    sfx('select');
    loadCrew();
    promptEl.value = drafts.get(pane) || '';
    autoGrow();
    nameInput.value = byPane.get(pane)?.name || '';
    saveBtn.hidden = true;
    outEl.textContent = '';
    outEl.dataset.pane = '';
    readerEl.replaceChildren();
    Object.assign(tr, { pane: null, rev: '', blocks: null });
    outLoading(true);
  }
  // Phone: the agent page is a full screen, so the system Back closes it.
  if (!sheetOpen && isPhone()) { history.pushState({ orcaSheet: true }, '', '#' + enc(pane)); pushed = true; }
  else if (location.hash.slice(1) !== pane) history.replaceState(history.state, '', '#' + enc(pane));
  const wasOpen = sheetOpen;
  sheetOpen = true;
  sheet.hidden = false;
  scrim.hidden = false;
  if (!wasOpen && !isPhone() && safeGet('orca-side') !== '0') setExtra(true);
  else if (changed) sideChat();
  document.body.classList.add('sheet-open');
  requestAnimationFrame(() => { sheet.classList.add('in'); scrim.classList.add('in'); });
  stickBottom = true;
  render();
  loadOutput(true);
  if (outMode === 'term') liveStart();
  // After the page has risen: output at its end.
  setTimeout(() => {
    if (stickBottom) outEl.scrollTop = outEl.scrollHeight;
    placePanel();
    fadeKeys();
  }, 320);
}

const isPhone = () => !matchMedia('(min-width: 960px)').matches;
// Reader text size: A− / A+ step the conversation's zoom (remembered per browser).
const RD_SIZES = [0.85, 1, 1.15, 1.3, 1.5];
let rdSize = Math.max(0, RD_SIZES.indexOf(Number(safeGet('orca-reader-size')) || 1));
function applyRdSize() {
  document.documentElement.style.setProperty('--rd-zoom', String(RD_SIZES[rdSize]));
  $('#rd-smaller').disabled = rdSize === 0;
  $('#rd-bigger').disabled = rdSize === RD_SIZES.length - 1;
}
function stepRdSize(d) {
  rdSize = Math.min(RD_SIZES.length - 1, Math.max(0, rdSize + d));
  safeSet('orca-reader-size', String(RD_SIZES[rdSize]));
  applyRdSize();
}
$('#rd-smaller').addEventListener('click', () => stepRdSize(-1));
$('#rd-bigger').addEventListener('click', () => stepRdSize(1));
applyRdSize();
let sheetOpen = false;
let pushed = false;   // the phone page added a history entry that Back should consume
addEventListener('popstate', () => { if (sheetOpen && pushed) { pushed = false; closeSheet(true); } });

function closeSheet(fromBack = false) {
  const a = byPane.get(selected);
  if (a?.status === 'blocked') dismissed.set(a.pane, a.since);
  if (selected) drafts.set(selected, promptEl.value);
  selected = null;
  sheetOpen = false;
  liveStop();
  setExtra(false);
  sheet.classList.remove('in');
  scrim.classList.remove('in');
  document.body.classList.remove('sheet-open');
  if (pushed && !fromBack) { pushed = false; history.back(); }
  else if (!fromBack) history.replaceState(null, '', location.pathname + location.search);
  setTimeout(() => { if (!selected) { sheet.hidden = true; scrim.hidden = true; } }, 220);
  render();
}

function renderSheet() {
  if (!selected) return;
  const a = byPane.get(selected);
  if (!a) { closeSheet(); return; }
  paintLookButton(a);
  sheet.className = `sheet ${a.status === 'done' ? 'idle' : a.status}` + (sheet.classList.contains('in') ? ' in' : '') + (outMode === 'term' ? ' mode-term' : '');
  const st = ['working', 'idle', 'blocked', 'done'].includes(a.status) ? a.status : 'unknown';
  const badge = $('#sheet-badge');
  if (badge.dataset.st !== st) {
    badge.dataset.st = st;
    badge.className = 'badge ' + st;
    badge.querySelector('use').setAttribute('href', '#b-' + st);
  }
  badge.title = statusText(a.status);
  if (document.activeElement !== nameInput && saveBtn.hidden) nameInput.value = a.name || '';
  nameInput.placeholder = t('placeholder');
  const since = ago(a.since);
  $('#sheet-state').textContent = statusText(a.status) + (since ? ' ' + since : '');
  $('#sheet-where').textContent = placeName(a.tab);
  renderClaim(a);
  // Tags at the top of the card (tap: open the panel where they are edited).
  const tl = $('#sheet-tagline');
  const tkey = a.tags.join(',') + a.tags.map(x => tagSlots[x]).join(',');
  if (tl.dataset.key !== tkey) {
    tl.dataset.key = tkey;
    tl.replaceChildren(...a.tags.slice(0, 3).map(x => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tagmini'; b.textContent = '#' + x;
      b.style.setProperty('--tag', tagColor(x));
      b.addEventListener('click', () => setExtra(true, 'settings'));
      return b;
    }));
  }
  $('#sheet-where').title = `${placeName(a.tab)} · ${t('paneOf', shortPane(a.pane))}`;
  $('#sheet-needs').hidden = a.status !== 'blocked';
  $('#sheet-title').textContent = a.title || '';
  const fmtTokens = n => new Intl.NumberFormat(lang, { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0);
  const tokenLine = a.usage && a.usage.total > 0 ? t('agentTokens', fmtTokens(a.usage.input), fmtTokens(a.usage.output)) : '';
  const contextLine = Number.isFinite(a.context?.tokens) ? `${t('ctxNow')}: ${fmtTokens(a.context.tokens)}` : '';
  $('#sheet-meta').textContent = `${a.agent} · ${t('paneOf', shortPane(a.pane))} · ${a.cwd}${contextLine ? `\n${contextLine}` : ''}${tokenLine ? `\n${tokenLine}` : ''}`;
  promptEl.placeholder = t('replyPlaceholder');
  const sug = suggestName(a.title);
  const sBtn = $('#sheet-suggest');
  sBtn.hidden = !!a.name || !sug;
  sBtn.dataset.value = sug;
  sBtn.textContent = t('suggest', sug);
  $('#sheet-clear').hidden = !a.name;
  renderTags(a);
  renderModel(a);
  renderCtx();
  renderCrew();
  renderLinks(a);
  $('#sheet-stop').hidden = a.status !== 'working';
  $('#sheet-sleep-actions').hidden = a.state === 'sleeping';
  $('#sheet-sleep-actions').setAttribute('aria-label', t('sleep'));
  $('#sheet-sleep-actions').querySelectorAll('[data-sleep-minutes]').forEach(b => { const n = Number(b.dataset.sleepMinutes); b.textContent = t(n === 0 ? 'sleepNow' : n === 15 ? 'sleep15' : 'sleep60'); });
  const sc = $('#sheet-compact');
  sc.textContent = t('compactNow');
  sc.hidden = a.agent !== 'claude' || !(access.admin || isMine(a));
  $('#sleep-set').hidden = $('#sheet-sleep-actions').hidden && sc.hidden;
  sc.disabled = ['working', 'blocked'].includes(a.status);
  sc.title = sc.disabled ? statusText(a.status) : t('ctxTooltip');
  if (histFor.terminal !== a.terminal || (a.jobs?.last || 0) !== histFor.last) loadHistory(a);
  if ((a.jobs?.last || 0) !== jobsFor.last || jobsFor.pane !== a.pane || (a.status === 'working') !== !!jobsFor.running) loadJobs();
  else renderJobs();
}

// ─── Claim: who is on this agent (anyone can still act on it) ─────────────────
let claimArmed = null;
function renderClaim(a) {
  const b = $('#sheet-claim');
  const c = a.claim;
  const mine = isMine(a);
  b.className = 'claim' + (c ? ' held' : ' free') + (mine ? ' mine' : '') + (claimArmed === a.pane ? ' armed' : '');
  if (c) { const [bg, ink] = whoColor(c); b.style.setProperty('--who', bg); b.style.setProperty('--who-ink', ink); }
  b.textContent = !c ? '+ ' + t('claimBtn') : claimArmed === a.pane ? t('claimTakeSure', c.name) : (mine && !c.team ? t('claimYou') : c.name);
  b.title = !c ? t('claimFree') : t('claimTip', mine ? t('claimYou') : c.name, ago(c.at));
  b.setAttribute('aria-haspopup', 'menu');
  b.setAttribute('aria-label', b.title);
}
// The chip opens a small menu: claim it, assign it to someone, or release it.
const claimMenu = $('#claim-menu');
function closeClaimMenu() { claimMenu.hidden = true; $('#sheet-claim').setAttribute('aria-expanded', 'false'); }
async function doClaim(a, mode, to) {
  closeClaimMenu();
  try {
    const r = await post(`/api/agents/${enc(a.pane)}/claim`, { mode, to });
    a.claim = r.claim; renderClaim(a); render();
    sfx(mode === 'release' ? 'key' : 'focus');
    if (mode === 'release') toast(t('releasedToast', label(a)));
    else if (mode === 'assign' && r.claim && r.claim.id !== me?.id) toast(t('assignedToast', label(a), r.claim.name));
    else toast(t('claimedToast', label(a)));
    refresh();
  } catch (err) { toast(errText(err), true); }
}
$('#sheet-compact').addEventListener('click', () => { if (selected) compactContext(selected, $('#sheet-compact')); });
$('#sheet-sleep-actions').addEventListener('click', e => { const b = e.target.closest('[data-sleep-minutes]'); if (b && selected) doSleep(selected, Number(b.dataset.sleepMinutes)); });

$('#sheet-claim').addEventListener('click', e => {
  e.stopPropagation();
  const a = byPane.get(selected);
  if (!a) return;
  if (!claimMenu.hidden) { closeClaimMenu(); return; }
  const mine = isMine(a);
  const items = [];
  if (!mine || a.claim?.team) items.push([a.claim && !a.claim.team ? t('claimTakeMe') : t('claimMe'), () => doClaim(a, a.claim ? 'take' : 'claim'), me]);
  for (const p of people) if (p.id !== me?.id && p.id !== a.claim?.id) items.push([t(p.team ? 'assignTeam' : 'assignTo', p.name), () => doClaim(a, 'assign', p.id), p]);
  if (mine) items.push([t('claimRelease'), () => doClaim(a, 'release'), null]);
  claimMenu.replaceChildren(...items.map(([text, go, p]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'menuitem');
    const dot = document.createElement('i');
    if (p) { const [bg, ink] = whoColor(p); dot.style.setProperty('--who', bg); dot.style.setProperty('--who-ink', ink); dot.textContent = p.initial; }
    else dot.className = 'none';
    b.append(dot, text);
    b.addEventListener('click', go);
    return b;
  }));
  const chip = $('#sheet-claim').getBoundingClientRect(), box = sheet.getBoundingClientRect();
  claimMenu.style.left = Math.round(chip.left - box.left) + 'px';
  claimMenu.style.top = Math.round(chip.bottom - box.top + 6) + 'px';
  claimMenu.hidden = false;
  $('#sheet-claim').setAttribute('aria-expanded', 'true');
  claimMenu.querySelector('button')?.focus();
});
document.addEventListener('click', e => { if (!claimMenu.hidden && !claimMenu.contains(e.target)) closeClaimMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !claimMenu.hidden) { e.stopImmediatePropagation(); closeClaimMenu(); } }, true);
// Heads-up when someone takes over an agent you were on.
let prevClaims = new Map();
function noticeTakeovers(list) {
  if (me) for (const a of list) {
    const was = prevClaims.get(a.terminal);
    if (was === undefined) continue;
    if (a.claim?.team && was !== a.claim.id) { if (a.claim.by && a.claim.by.id !== me.id) toast(t('teamAssigned', label(a), a.claim.by.name, a.claim.name), false, 6000); continue; }
    if (was === me.id && a.claim && a.claim.id !== me.id && !a.claim.team) {
      const by = a.claim.by;
      toast(by && by.id !== a.claim.id ? t('reassigned', label(a), a.claim.name, by.name) : t('takenToast', label(a), a.claim.name), true, 6000);
    } else if (a.claim?.id === me.id && was !== me.id && a.claim.by && a.claim.by.id !== me.id) {
      toast(t('assignedYou', label(a), a.claim.by.name), false, 6000); sfx('done');
    }
  }
  prevClaims = new Map(list.map(a => [a.terminal, a.claim?.id || null]));
}

// ─── Latest jobs: each finished turn (what you asked → the agent's last reply) ──
// ─── Stop / End ───────────────────────────────────────────────────────────────
// Stop interrupts the job (the agent stays). End shows what would be lost, then asks the
// agent to quit and closes its pane; the server saves its last output to the Journal.
$('#sheet-stop').addEventListener('click', async () => {
  const pane = selected, a = byPane.get(pane);
  if (!a) return;
  const btn = $('#sheet-stop');
  btn.disabled = true;
  try {
    const r = await post(`/api/agents/${enc(pane)}/stop`);
    toast(t(r.status === 'exited' ? 'stopExited' : r.status === 'working' ? 'stopStill' : 'stopped', label(a)), r.status === 'working');
    setTimeout(() => loadOutput(true), 400);
    refresh();
  } catch (err) { toast(errText(err), true); }
  finally { btn.disabled = false; }
});

const endDialog = $('#end-dialog');
const endForm = $('#end-form');
let endPane = null;
function endLine(text, warn) { const li = document.createElement('li'); li.textContent = text; if (warn) li.className = 'warn'; return li; }
$('#sheet-end').addEventListener('click', async () => {
  const a = byPane.get(selected);
  if (!a) return;
  endPane = a.pane;
  $('#end-title').textContent = t('endTitle', label(a));
  const list = $('#end-warn');
  list.replaceChildren(endLine(t('endChecking')));
  const go = endForm.querySelector('.end-go');
  go.disabled = true;
  go.textContent = t('endConfirm');
  endDialog.showModal();
  endForm.querySelector('[value="cancel"]').focus();
  try {
    const c = await call(`/api/agents/${enc(a.pane)}/endcheck`);
    if (endPane !== a.pane) return;
    const rows = [];
    if (c.status === 'working') rows.push(endLine(t('endWorking'), true));
    if (c.status === 'blocked') rows.push(endLine(t('endBlocked'), true));
    if (c.dirty) rows.push(endLine(t('endDirty', c.dirty), true));
    if (c.worktree) rows.push(endLine(t('endWorktree', c.worktree)));
    if (c.linked?.length) rows.push(endLine(t('endLinked', c.linked.join(', ')), true));
    if (c.lastInWs) rows.push(endLine(t('endLastWs', c.wsLabel || wsName(wsOf(a.tab))), true));
    if (c.holder) rows.push(endLine(t('endHolder', c.holder), true));
    if (c.memKB) rows.push(endLine(t('endMem', fmtKB(c.memKB))));
    if (c.ranFor) rows.push(endLine(t('endRan', dur(c.ranFor))));
    if (!rows.some(r => r.className === 'warn')) rows.push(endLine(t('endNothing')));
    list.replaceChildren(...rows);
  } catch (err) { list.replaceChildren(endLine(errText(err), true)); }
  go.disabled = false;
});
endForm.querySelector('[value="cancel"]').addEventListener('click', () => endDialog.close());
endForm.addEventListener('submit', async e => {
  e.preventDefault();
  const pane = endPane, a = byPane.get(pane);
  if (!pane || !a) return endDialog.close();
  const go = endForm.querySelector('.end-go');
  go.disabled = true;
  go.textContent = t('ending');
  try {
    const r = await post(`/api/agents/${enc(pane)}/end`);
    endDialog.close();
    drafts.delete(pane);
    if (selected === pane) closeSheet();
    toast(t(r.mode === 'forced' ? 'endedForced' : 'endedClean', label(a)), false, 4000);
    sfx('sent');
    await refresh();
  } catch (err) { toast(errText(err), true); }
  finally { endPane = null; go.disabled = false; go.textContent = t('endConfirm'); }
});

// ─── History: this agent in the Journal (7 days) ─────────────────────────────
const histEl = $('#sheet-history');
let histFor = { terminal: null, last: -1, entries: [] };
const HIST_SKIP = new Set(['agent.keys']); // the panel shows what matters; the Journal has all
async function loadHistory(a) {
  const key = a.terminal;
  histFor = { terminal: key, last: a.jobs?.last || 0, entries: histFor.terminal === key ? histFor.entries : [] };
  renderHistory(a);
  try {
    const r = await call(`/api/journal?terminal=${enc(key)}&days=7&limit=60`);
    if (histFor.terminal !== key) return;
    histFor.entries = r.entries.filter(x => !HIST_SKIP.has(x.event));
  } catch { /* journal unreachable: keep what we had */ }
  if (byPane.get(selected)?.terminal === key) renderHistory(byPane.get(selected));
}
function hhmm(ts) { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
function renderHistory(a) {
  const list = histFor.entries;
  const hn = $('#sheet-extra [data-ctab="history"] .ctab-n');
  hn.textContent = list.length ? String(list.length) : '';
  hn.title = list.length ? t('histN', list.length) : '';
  histEl.querySelector('.hall').href = '/journal.html?agent=' + enc(a.terminal) + '&name=' + enc(label(a));
  const ol = histEl.querySelector('.hlist');
  if (!list.length) { ol.replaceChildren(Object.assign(document.createElement('li'), { className: 'hempty', textContent: t('histEmpty') })); return; }
  const J = window.OrcaJText;
  const dayOf = ts => {
    const d = new Date(ts), now = new Date(), y = new Date(now); y.setDate(now.getDate() - 1);
    if (d.toDateString() === now.toDateString()) return t('histToday');
    if (d.toDateString() === y.toDateString()) return t('histYesterday');
    return d.toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'short' });
  };
  let lastDay = '';
  ol.replaceChildren(...list.slice(0, 25).flatMap(x => {
    const out = [];
    const day = dayOf(x.ts);
    if (day !== lastDay) { lastDay = day; out.push(Object.assign(document.createElement('li'), { className: 'hday', textContent: day })); }
    const li = document.createElement('li');
    li.className = 'h-' + (x.group || 'other');
    out.push(li);
    const when = document.createElement('time');
    when.dateTime = new Date(x.ts).toISOString();
    when.textContent = hhmm(x.ts);
    const p = document.createElement('p');
    p.textContent = J ? J.describe(x, lang, me) : x.event;
    li.append(when, p);
    const d = J?.detail(x);
    if (d) { const q = document.createElement('p'); q.className = 'hdet'; q.textContent = d; li.append(q); }
    return out;
  }));
}

// ORCA Artifacts button: shown once `operio-orca artifact setup` saved the app's address.
call('/api/artifacts').then(({ url }) => {
  const a = $('#artifacts-btn');
  if (!url || !a) return;
  a.href = '/api/artifacts/open'; // signs you in when the app uses ORCA sign-in
  a.title = t('artifacts');
  a.setAttribute('aria-label', a.title);
  a.hidden = false;
}).catch(() => { /* older panel or offline: no button */ });

// Journal button: how many finished days nobody has reviewed yet.
function renderJournalBadge(j) {
  const n = j?.toReview || 0;
  const b = $('#journal-badge');
  b.hidden = !n;
  b.textContent = n > 9 ? '9+' : String(n);
  const btn = $('#journal-btn');
  btn.title = n ? t('journalN', n) : t('journal');
  menuDot();
}
// A dot on the ⋯ button when something inside the menu waits (journal days to review).
function menuDot() {
  const dot = document.querySelector('#more-btn .mm-btn-dot');
  if (dot) dot.hidden = $('#journal-badge').hidden;
}

let jobsFor = { pane: null, last: 0, running: null, jobs: [], at: 0, skew: 0 };
const jobsEl = $('#sheet-jobs');
async function loadJobs() {
  const pane = selected;
  if (!pane) return;
  const a = byPane.get(pane);
  jobsFor = { ...jobsFor, pane, last: a?.jobs?.last || 0, running: a?.status === 'working' ? (jobsFor.running || {}) : null };
  try {
    const r = await call(`/api/agents/${enc(pane)}/jobs`);
    if (selected !== pane) return;
    jobsFor = { pane, last: r.jobs[0]?.end || 0, running: r.running, jobs: r.jobs, skew: r.now - Date.now() };
  } catch { if (selected === pane && jobsFor.pane !== pane) jobsFor.jobs = []; }
  renderJobs();
}
function jobRow(j, now) {
  const li = document.createElement('li');
  const when = document.createElement('span');
  when.className = 'jwhen';
  const said = document.createElement('p');
  said.className = 'jsaid';
  if (j) {
    when.textContent = t('jobAgo', ago(j.end));
    if (j.start) { const d = document.createElement('small'); d.textContent = t('jobTook', dur(j.end - j.start)); when.append(d); }
    said.textContent = j.said || j.title || '—';
    li.append(when, said);
    if (j.ask) {
      const ask = document.createElement('p');
      ask.className = 'jask';
      ask.title = t('jobAsked');
      ask.textContent = j.ask;
      li.append(ask);
    }
  } else {
    li.className = 'now';
    when.textContent = t('jobNow');
    const st = jobsFor.running?.start;
    if (st) { const d = document.createElement('small'); d.textContent = dur(now - st); when.append(d); }
    said.textContent = byPane.get(selected)?.title || '';
    li.append(when, said);
  }
  return li;
}
function renderJobs() {
  const a = byPane.get(selected);
  const list = jobsFor.pane === selected ? jobsFor.jobs : [];
  const running = a?.status === 'working' || a?.status === 'blocked';
  jobsEl.hidden = !list.length;
  if (!list.length) return;
  const now = Date.now() + jobsFor.skew;
  const n = a?.jobs?.n || 0;
  jobsEl.querySelector('.jcount').textContent = n ? t('jobsN', n) : '';
  const last = list[0];
  jobsEl.querySelector('.jlast').textContent = `${ago(last.end)} · ${last.said || last.title || ''}`;
  const ol = jobsEl.querySelector('ol');
  ol.replaceChildren(...(running ? [jobRow(null, now)] : []), ...list.map(j => jobRow(j, now)));
}
jobsEl.addEventListener('toggle', () => { try { localStorage.setItem('orca-jobs-open', jobsEl.open ? '1' : '0'); } catch { /* private mode */ } });
try { jobsEl.open = localStorage.getItem('orca-jobs-open') === '1'; } catch { /* private mode */ }

// ─── Context size: read from the agent's own status line ─────────────────────
// Claude prints "ctx 65% (654k/1.0M)" (context-gauge) and "ctx ███ 26% 260k/1.0M" (status bar);
// Codex prints "N% context left". The last mention in the output wins; the last good reading
// per agent is kept, so a read that misses the line doesn't blank the badge.
const ctxSeen = new Map(); // pane -> { pct, used, total }
function parseCtx(text) {
  let best = null;
  for (const m of text.matchAll(/\bctx\b[^%\n]{0,48}?(\d{1,3})%(?:[^\d\n]{0,4}(\d+(?:\.\d+)?[kKmM])(?:\s*\/\s*(\d+(?:\.\d+)?[kKmM]))?)?/g)) {
    best = { pct: +m[1], used: m[2] || '', total: m[3] || '' };
  }
  if (!best) {
    const c = [...text.matchAll(/(\d{1,3})% context left/gi)].pop();
    if (c) best = { pct: 100 - +c[1], used: '', total: '' };
  }
  return best && best.pct <= 100 ? best : null;
}
function renderCtx() {
  const el = $('#sheet-ctx');
  const c = selected && ctxSeen.get(selected);
  el.hidden = !c || rdMeterShown;
  if (!c || rdMeterShown) return;
  el.className = 'ctx ' + (c.pct >= 80 ? 'high' : c.pct >= 50 ? 'warn' : 'ok');
  el.querySelector('.ctx-fill').setAttribute('stroke-dasharray', `${Math.max(2, c.pct)} 100`);
  el.querySelector('.ctx-pct').textContent = c.pct + '%';
  const of = c.used ? (c.total ? `${c.used} / ${c.total}` : c.used) : t('ctxWord');
  el.querySelector('.ctx-of').textContent = of;
  const label = t('ctxLabel', c.pct, c.used && c.total ? ` (${c.used} / ${c.total})` : '');
  el.title = label;
  el.setAttribute('aria-label', label);
}

// The output follows its end unless you scrolled up to read.
let stickBottom = true;
outEl.addEventListener('scroll', () => { stickBottom = outEl.scrollHeight - outEl.scrollTop - outEl.clientHeight < 24; });

// Read the question and the first numbered option from the end of the output.
function readAsk(text) {
  const tail = text.split('\n').slice(-24);
  let question = '', option = '';
  for (const line of tail) {
    const q = line.replace(/^[\s│|●❯›>*-]+/, '').trim();
    if (/\?\s*$/.test(q) && q.length > 3) question = q;
    const m = line.match(/^[\s│|]*(?:[❯›>]\s*)?1[.)]\s+(.+?)\s*[│|]?\s*$/);
    if (m) option = m[1].trim();
  }
  return { question, option };
}

function renderAsk() {
  const a = byPane.get(selected);
  const blocked = a?.status === 'blocked';
  const { question, option } = blocked ? readAsk(outEl.textContent) : {};
  const needs = $('#sheet-needs');
  needs.textContent = question ? t('asks', question) : t('needsYou');
  const ans = $('#answer-key');
  ans.parentElement.hidden = !(blocked && option);
  ans.hidden = false;
  if (option) ans.textContent = `1 · ${option.slice(0, 60)}`;
  $('#sheet-keys .key[data-key="enter"]')?.classList.toggle('primary', ans.parentElement.hidden);
  fadeKeys();
}

// The output is always shown (Reader or Terminal); opening an agent starts at the latest line.
const termBox = $('#term-box');
function outToBottom() { stickBottom = true; outEl.scrollTop = outEl.scrollHeight; renderReader(true); }

// Reader | Terminal. Reader is the agent's conversation laid out to read (reader.js); Terminal is
// the raw mirror. The choice is remembered on this device.
const readerEl = $('#sheet-reader');
let outMode = safeGet('orca-out-mode') === 'term' ? 'term' : 'reader';
let readerStick = true;
let readerSrc = null;
const readerOpen = new Set();
// ─── Live terminal in the card ────────────────────────────────────────────────
// The pane's screen (ANSI) is redrawn every ~0.4 s; what you type goes straight to the pane.
// Same PIN and folder rules as shells (server: /api/term). History stays the Reader's job.
const live = { term: null, pane: null, poll: null, last: '', busy: false, buf: '', flush: null, size: '' };
const liveHost = $('#live-term'), liveLocked = $('#live-locked'), liveLockBtn = $('#live-lock');
function liveShowLocked(on) {
  liveLocked.hidden = !on; liveHost.hidden = on; liveLockBtn.hidden = on;
}
function liveEnsure() {
  if (live.term) return live.term;
  live.term = new window.Terminal({ fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: 12, cursorBlink: true, scrollback: 0, theme: termTheme(), convertEol: false });
  live.term.open(liveHost);
  live.term.onData(d => {
    if (!live.pane) return;
    live.buf += d;
    if (live.flush) return;
    live.flush = setTimeout(() => {
      const text = live.buf, pane = live.pane; live.buf = ''; live.flush = null;
      if (text && pane) post(`/api/term/${enc(pane)}/input`, { text }).then(() => setTimeout(livePoll, 120)).catch(e => { if (e.message === 'shell_locked') liveShowLocked(true); });
    }, 25);
  });
  return live.term;
}
// Fit the font so the pane's width fits the card; below 8 px it scrolls sideways instead.
function liveFit(cols, rows) {
  const w = liveHost.clientWidth - 14;
  const fs = Math.max(8, Math.min(13, Math.floor((w / cols) / 0.6)));
  const key = `${cols}x${rows}@${fs}`;
  if (key === live.size) return;
  live.size = key;
  try { live.term.options.fontSize = fs; } catch { /* */ }
  try { live.term.resize(cols, rows); } catch { /* */ }
}
async function livePoll() {
  if (live.busy || !live.pane || document.hidden || liveHost.hidden) return;
  live.busy = true;
  const pane = live.pane;
  try {
    const r = await call(`/api/term/${enc(pane)}`);
    if (live.pane !== pane) return;
    liveFit(Math.max(20, r.cols || 80), Math.max(8, r.rows || 30));
    if (typeof r.text === 'string' && r.text !== live.last) {
      live.last = r.text;
      live.term.write('\x1b[2J\x1b[3J\x1b[H' + r.text.replace(/\r?\n/g, '\r\n'));
    }
  } catch (e) {
    if (e.message === 'shell_locked') { liveStop(); liveShowLocked(true); }
    else if (e.message === 'not_yours' || e.message === 'gone') { liveStop(); toast(errText(e), true); }
  } finally { live.busy = false; }
}
function liveStart() {
  if (!selected || !sheetOpen || outMode !== 'term') return;
  if (!shellUnlocked()) { liveStop(); liveShowLocked(true); return; }
  liveShowLocked(false);
  liveEnsure();
  try { live.term.options.theme = termTheme(); } catch { /* */ }
  if (live.pane !== selected) {
    if (live.pane) post(`/api/term/${enc(live.pane)}/zoom`, { on: false }).catch(() => {});
    live.pane = selected; live.last = ''; live.size = ''; live.term.reset();
    // Zoom the pane on the desktop while it is open here: a split is often ~35 columns wide.
    post(`/api/term/${enc(live.pane)}/zoom`, { on: true }).catch(() => {});
  }
  if (!live.poll) live.poll = setInterval(livePoll, 400);
  livePoll();
}
function liveStop() {
  if (live.poll) { clearInterval(live.poll); live.poll = null; }
  if (live.pane) post(`/api/term/${enc(live.pane)}/zoom`, { on: false }).catch(() => {}); // restore the split
  live.pane = null;
}
$('#live-unlock').addEventListener('click', () => openShellConfirm(() => liveStart()));
liveLockBtn.addEventListener('click', async () => {
  try { await post('/api/shell/lock'); access.shell.unlockedUntil = 0; } catch { /* */ }
  liveStop(); liveShowLocked(true); toast(t('lockNow'));
});

// Terminal is a live xterm of the agent's pane (keys go straight in), behind the shell PIN.
// The text mirror (#sheet-output) stays as the hidden source for the recap, context and screen Reader.
function applyOutMode() {
  const reader = outMode === 'reader';
  outEl.hidden = true;
  readerEl.hidden = !reader;
  $('.dock').classList.toggle('mode-term', !reader);
  sheet.classList.toggle('mode-term', !reader);
  document.querySelectorAll('.term-mode button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === outMode)));
  if (reader) { liveStop(); renderReader(true); if (selected) loadOutput(true); } else { $('#sheet-rdhead').hidden = true; rdMeterShown = false; renderCtx(); liveStart(); }
}
// Agents with a session log (the server has a Reader for them): the Reader shows it exactly; the rest: the screen.
const TRANSCRIPT_KINDS = ['claude', 'opencode', 'ollama', 'codex', 'gemini', 'hermes'];
const tr = { pane: null, rev: '', blocks: null, ctx: null, busy: false };
async function loadTranscript() {
  const pane = selected;
  const a = byPane.get(pane);
  if (!pane || outMode !== 'reader' || tr.busy) return;
  if (a && !TRANSCRIPT_KINDS.includes(a.agent)) { if (tr.pane !== pane) Object.assign(tr, { pane, rev: '', blocks: null, ctx: null }); return; }
  tr.busy = true;
  try {
    // Ask only for what changed: blocks from the last one we have (it may have grown).
    const have = tr.pane === pane && Array.isArray(tr.blocks) ? tr.blocks.filter(b => b.n != null).at(-1)?.n : null;
    const q = tr.pane === pane && tr.rev ? '?rev=' + encodeURIComponent(tr.rev) + (have != null ? '&since=' + have : '') : '';
    const r = await call(`/api/agents/${enc(pane)}/transcript${q}`);
    if (selected !== pane) return;
    if (r.same) { renderReader(); return; } // nothing new in the log; status or context may still have moved
    let blocks = r.blocks || null;
    if (blocks && r.since != null && tr.pane === pane && Array.isArray(tr.blocks)) {
      const kept = tr.blocks.filter(b => b.n != null && b.n < r.since); // the trailing ask block is always re-sent
      blocks = kept.concat(blocks).slice(-400);
    }
    Object.assign(tr, { pane, rev: r.rev || '', blocks, ctx: r.ctx || null });
    renderReader();
  } catch { /* keep the screen Reader */ }
  finally { tr.busy = false; if (selected === pane) outLoading(false); }
}
// The Reader follows a working agent about once a second (an unchanged transcript costs one stat).
setInterval(() => { if (sheetOpen && selected && outMode === 'reader' && !document.hidden) loadTranscript(); }, 1000);
// Reader header: the agent's kind, its model and how full its context is (from the log when it has one).
function renderReaderHead() {
  const el = $('#sheet-rdhead');
  const a = selected && byPane.get(selected);
  const label = a && OrcaReader.kindLabel(a.agent);
  el.hidden = outMode !== 'reader' || !label;
  rdMeterShown = false;
  if (el.hidden) { renderCtx(); return; }
  el.querySelector('.rd-kind').textContent = label;
  el.querySelector('.rd-model').textContent = OrcaReader.modelLabel((tr.pane === selected && tr.ctx?.model) || a.model);
  const view = OrcaReader.ctxView(tr.pane === selected && tr.ctx ? tr.ctx : Number.isFinite(a.context?.tokens) ? { tokens: a.context.tokens } : null);
  const meter = el.querySelector('.rd-meter');
  meter.hidden = !view;
  if (view) {
    const hasPct = view.pct != null;
    rdMeterShown = hasPct;
    meter.className = 'rd-meter ' + view.level + (hasPct ? '' : ' nobar');
    meter.querySelector('i').style.setProperty('--pct', (hasPct ? Math.max(2, view.pct) : 0) + '%');
    meter.querySelector('.rd-pct').textContent = hasPct ? `${view.pct}% · ${t('rdCtxOf', view.used, view.window)}` : t('rdTokens', view.used);
    const full = t('ctxLabel', hasPct ? view.pct : '?', ` (${hasPct ? t('rdCtxOf', view.used, view.window) : t('rdTokens', view.used)})`);
    meter.title = full; meter.setAttribute('aria-label', full);
  }
  renderCtx(); // the ring above is only for kinds the log can't measure
}
let trDraw = null; // { pane, state }: what the transcript drew last, so a poll redraws only new or changed blocks
function renderReader(toBottom = false) {
  if (outMode !== 'reader' || termBox.hidden || !window.OrcaReader) return;
  renderReaderHead();
  const useTr = tr.pane === selected && Array.isArray(tr.blocks) && tr.blocks.length;
  const thinking = !!useTr && OrcaReader.isThinking(byPane.get(selected)?.status, tr.blocks);
  const text = outEl.textContent;
  const key = (outEl.dataset.pane || '') + '\u0000' + (useTr ? 'tr:' + tr.rev + (thinking ? ':T' : '') : text);
  if (key === readerSrc && !toBottom) return;
  const sameAgent = readerSrc != null && readerSrc.split('\u0000')[0] === (outEl.dataset.pane || '');
  if (!sameAgent) readerOpen.clear();
  readerSrc = key;
  readerEl.querySelectorAll('details[open]').forEach(d => readerOpen.add(d.dataset.key));
  const fromEnd = readerEl.scrollHeight - readerEl.scrollTop;
  try {
    if (useTr) {
      let think = readerEl.querySelector('.rthink');
      if (thinking && !think) {
        think = document.createElement('div'); think.className = 'rthink'; think.setAttribute('role', 'status');
        think.append(document.createElement('i'), document.createElement('i'), document.createElement('i'), Object.assign(document.createElement('span'), { textContent: t('rdThinking') }));
      } else if (!thinking && think) { think.remove(); think = null; }
      const res = OrcaReader.patchTranscript(readerEl, tr.blocks, document, readerOpen, t, trDraw?.pane === selected ? trDraw.state : null, thinking && think.parentNode === readerEl ? think : null);
      trDraw = { pane: selected, state: res.state };
      if (thinking) readerEl.appendChild(think);
    } else {
      trDraw = null;
      readerEl.replaceChildren(OrcaReader.render(OrcaReader.parse(text), document, readerOpen, t));
    }
  } catch { trDraw = null; readerEl.textContent = text; }
  if (toBottom || readerStick || !sameAgent) {
    readerEl.scrollTop = readerEl.scrollHeight; readerStick = true;
    // Again once layout settles (fonts, the sheet's rise), so the last line is never cut.
    requestAnimationFrame(() => { if (readerStick) readerEl.scrollTop = readerEl.scrollHeight; });
    setTimeout(() => { if (readerStick) readerEl.scrollTop = readerEl.scrollHeight; }, 350);
  }
  else readerEl.scrollTop = readerEl.scrollHeight - fromEnd;
}
// Only a person scrolling unpins the Reader from the end; layout growing under a programmatic
// scroll (fonts, the sheet's rise, a re-render) must not.
let readerUserAt = 0;
for (const ev of ['wheel', 'touchstart', 'pointerdown', 'keydown']) readerEl.addEventListener(ev, () => { readerUserAt = Date.now(); }, { passive: true });
readerEl.addEventListener('scroll', () => {
  if (Date.now() - readerUserAt > 1500) return;
  readerStick = readerEl.scrollHeight - readerEl.scrollTop - readerEl.clientHeight < 24;
});
new ResizeObserver(() => { if (readerStick && !readerEl.hidden) readerEl.scrollTop = readerEl.scrollHeight; }).observe(readerEl);
readerEl.addEventListener('toggle', e => { const d = e.target; if (d.dataset?.key) d.open ? readerOpen.add(d.dataset.key) : readerOpen.delete(d.dataset.key); }, true);
function copyPath(elm) {
  const v = elm.dataset.copy;
  (navigator.clipboard?.writeText(v) || Promise.reject()).then(() => toast(t('rdCopied', v)), () => {
    const r = document.createRange(); r.selectNodeContents(elm); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
  });
}
readerEl.addEventListener('click', e => { const c = e.target.closest('[data-copy]'); if (c) copyPath(c); });
readerEl.addEventListener('keydown', e => { const c = e.target.closest?.('[data-copy]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); copyPath(c); } });
document.querySelectorAll('.term-mode button').forEach(b => b.addEventListener('click', () => {
  outMode = b.dataset.mode; safeSet('orca-out-mode', outMode); applyOutMode();
}));
applyOutMode();

// ─── Client view ──────────────────────────────────────────────────────────────
// What the business sees: no agent kind, model, tokens, folders, terminal or keys, and steps are
// counted instead of named. Hosted panels always show it to client people; operators (the free panel,
// Operio staff) can switch it on from More to see exactly what a client sees. Before /api/meta
// answers, the last view on this device is used so nothing technical flashes up.
let clientView = false;
function applyViewMode() {
  const v = meta.view || { mode: safeGet('orca-view-last') === 'client' ? 'client' : 'operator', canSwitch: false };
  const pick = v.canSwitch ? (safeGet('orca-view') || v.mode) : v.mode;
  clientView = pick === 'client';
  if (meta.view) safeSet('orca-view-last', clientView ? 'client' : 'operator');
  document.body.classList.toggle('client-view', clientView);
  window.OrcaReader?.setPlain(clientView);
  const b = $('#view-mode');
  b.hidden = !v.canSwitch;
  b.setAttribute('aria-pressed', String(clientView));
  if (clientView && outMode === 'term') { outMode = 'reader'; applyOutMode(); }
  trDraw = null; // steps are drawn differently: redraw the whole Reader
  if (sheetOpen && selected) renderReader();
}
applyViewMode();
$('#view-mode').addEventListener('click', () => {
  if (!meta.view?.canSwitch) return;
  safeSet('orca-view', clientView ? 'operator' : 'client');
  applyViewMode();
  toast(t(clientView ? 'viewClientOn' : 'viewClientOff'));
});

// ─── Answers + reply chips (from the agent's own question, else its screen) ───
// Blocked: one big button per option. Idle: the reply chips under its last answer.
const RISKY_RE = /don.t ask again|always allow|\bno\b|reject|deny|delete|remove|deploy|force/i;
let reply = { pane: null, data: {} };
let ans = { sig: '', qi: 0, picks: [], multi: new Set(), other: false, armed: null, busy: false };
let chipsSent = '';
async function loadReply() {
  const pane = selected;
  if (!pane) return;
  try {
    const r = await call(`/api/agents/${enc(pane)}/reply`);
    if (selected !== pane) return;
    reply = { pane, data: r || {} };
  } catch { /* keep the last one */ }
  renderReply();
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function renderReply() {
  const a = byPane.get(selected);
  const d = reply.pane === selected ? reply.data : {};
  const box = $('#answers');
  const dock = $('.dock');
  // The server offers a question or menu only while one is open (blocked, or idle with a menu on screen).
  const live = a && a.status !== 'working';
  const qs = live ? d.ask?.questions || null : null;
  const menu = live && !qs && (a.status === 'blocked' || d.open) ? d.screen : null;
  dock.classList.toggle('blocked', a?.status === 'blocked');
  const showing = !!(qs?.length || menu?.options?.length);
  dock.classList.toggle('asking', showing);
  box.hidden = !showing;
  if (!showing) { ans.sig = ''; box.replaceChildren(); }
  else {
    const sig = selected + JSON.stringify(qs || menu);
    if (sig !== ans.sig) { ans = { sig, qi: 0, picks: [], multi: new Set(), other: false, armed: null, busy: false }; }
    drawAnswers(box, qs, menu);
  }
  renderChips(a, d);
}
async function sendAnswer(body) {
  const pane = selected;
  ans.busy = true;
  try {
    await post(`/api/agents/${enc(pane)}/answer`, body);
    sfx('sent');
    toast(t('ansSent'));
    ans.sig = 'sent:' + ans.sig;
    reply.data = {};
    renderReply();
    setTimeout(() => { loadOutput(true); refresh(); }, 900);
  } catch (err) {
    toast(errText(err), true);
    loadReply();
  } finally { ans.busy = false; }
}
// Risky labels take a second tap ("Sure? …") within 4 s.
function armedTap(key, go) {
  if (ans.armed !== key) { ans.armed = key; setTimeout(() => { if (ans.armed === key) { ans.armed = null; renderReply(); } }, 4000); renderReply(); return; }
  ans.armed = null; go();
}
function optButton(n, label, desc, { on = false, risky = false, key, onTap }) {
  const b = el('button', 'opt' + (on ? ' on' : '') + (risky ? ' risky' : '') + (ans.armed === key ? ' armed' : ''));
  b.type = 'button';
  b.append(el('b', 'opt-n', String(n)));
  const txt = el('span', 'opt-t');
  txt.append(el('span', 'opt-l', ans.armed === key ? t('ansSure', label) : label));
  if (desc) txt.append(el('small', 'opt-d', desc));
  b.append(txt);
  b.disabled = ans.busy;
  b.addEventListener('click', () => (risky ? armedTap(key, onTap) : onTap()));
  return b;
}
function drawAnswers(box, qs, menu) {
  // Redraw only when something changed: the panel refreshes every few seconds, and a rebuilt
  // "other" field loses the cursor (on a phone, the keyboard) in the middle of a word.
  const drawn = JSON.stringify([ans.sig, ans.qi, [...ans.multi], ans.other, ans.armed, ans.busy, lang, $('.dock').classList.contains('keys-open')]);
  if (box.dataset.drawn === drawn && box.childElementCount) return;
  box.dataset.drawn = drawn;
  const parts = [];
  if (menu) {
    if (menu.question) parts.push(el('p', 'ans-q', menu.question));
    for (const o of menu.options) parts.push(optButton(o.n, o.label, '', { risky: o.risky, key: 's' + o.n, onTap: () => sendAnswer({ screen: o.n }) }));
  } else {
    const q = qs[ans.qi];
    const head = el('p', 'ans-h');
    head.append(el('span', '', q.header || ''), el('span', 'ans-step', qs.length > 1 ? t('ansOf', ans.qi + 1, qs.length) : ''));
    parts.push(head, el('p', 'ans-q', q.question));
    const finish = () => {
      if (ans.qi + 1 < qs.length) { ans.qi += 1; ans.multi = new Set(); ans.other = false; renderReply(); }
      else sendAnswer({ answers: ans.picks });
    };
    q.options.forEach((o, i) => {
      const n = i + 1;
      parts.push(optButton(n, o.label, o.description, {
        on: q.multiSelect && ans.multi.has(n), risky: RISKY_RE.test(o.label), key: `q${ans.qi}o${n}`,
        onTap: () => {
          if (q.multiSelect) { ans.multi.has(n) ? ans.multi.delete(n) : ans.multi.add(n); renderReply(); return; }
          ans.picks[ans.qi] = { pick: [n] }; finish();
        },
      }));
    });
    const foot = el('div', 'ans-foot');
    if (ans.qi > 0) { const back = el('button', 'btn small', t('ansBack')); back.type = 'button'; back.addEventListener('click', () => { ans.qi -= 1; ans.multi = new Set(); ans.other = false; renderReply(); }); foot.append(back); }
    if (q.multiSelect) {
      const go = el('button', 'btn primary small', ans.qi + 1 < qs.length ? t('ansNext') : t('ansSend'));
      go.type = 'button';
      go.disabled = !ans.multi.size || ans.busy;
      go.title = t('ansMulti');
      go.addEventListener('click', () => { ans.picks[ans.qi] = { pick: [...ans.multi].sort() }; finish(); });
      foot.append(go);
    } else if (!ans.other) {
      const other = el('button', 'btn small', t('ansOther'));
      other.type = 'button';
      other.addEventListener('click', () => { ans.other = true; renderReply(); box.querySelector('.ans-other input')?.focus(); });
      foot.append(other);
    }
    if (!q.multiSelect && ans.other) {
      const f = el('form', 'ans-other');
      const input = el('input');
      input.placeholder = t('ansOtherPh'); input.maxLength = 500; input.enterKeyHint = 'send';
      const go = el('button', 'btn primary small', t('ansSend')); go.type = 'submit';
      f.append(input, go);
      f.addEventListener('submit', e => { e.preventDefault(); const v = input.value.trim(); if (!v) return; ans.picks[ans.qi] = { other: v }; finish(); });
      parts.push(f);
    }
    parts.push(foot);
  }
  const keysBtn = el('button', 'ans-keys', '⌨ ' + t('ansKeys'));
  keysBtn.type = 'button';
  keysBtn.setAttribute('aria-pressed', String($('.dock').classList.contains('keys-open')));
  keysBtn.addEventListener('click', () => { $('.dock').classList.toggle('keys-open'); renderReply(); });
  (parts.at(-1)?.classList?.contains('ans-foot') ? parts.at(-1) : (parts.push(el('div', 'ans-foot')), parts.at(-1))).append(keysBtn);
  // Keep a typed "other" answer while redrawing.
  const typed = box.querySelector('.ans-other input')?.value;
  box.replaceChildren(...parts);
  if (typed) { const i = box.querySelector('.ans-other input'); if (i) i.value = typed; }
}
function renderChips(a, d) {
  const box = $('#chips');
  const list = (a?.status === 'idle' || a?.status === 'done') ? d.chips || [] : [];
  const sig = selected + JSON.stringify(list);
  const show = list.length && sig !== chipsSent;
  box.hidden = !show;
  if (!show) return;
  if (box.dataset.sig === sig + ans.armed) return;
  box.dataset.sig = sig + ans.armed;
  box.replaceChildren(...list.map(c => {
    const b = el('button', 'chip small' + (c.isPrimary ? ' primary' : '') + (ans.armed === 'c' + c.key ? ' armed' : ''), ans.armed === 'c' + c.key ? t('ansSure', c.label) : c.label);
    b.type = 'button';
    b.title = c.text || '';
    const go = async () => {
      const pane = selected;
      try {
        await post(`/api/agents/${enc(pane)}/prompt`, { text: c.text || c.label });
        chipsSent = sig; box.hidden = true;
        sfx('sent'); toast(t('sent', label(byPane.get(pane))));
        setTimeout(() => { loadOutput(true); refresh(); }, 700);
      } catch (err) { toast(errText(err), true); }
    };
    b.addEventListener('click', () => (c.isRisky ? armedTap('c' + c.key, go) : go()));
    return b;
  }));
}

// The terminal's own footer (turn timer, status bar, input box, mode line, mod notices)
// only matters in the CLI: strip it from the bottom of the card's output. Only a run of
// such lines at the very end goes, so a question dialog (which ends in its own hint) stays.
const CHROME = [
  /^\s*$/, /^─{3,}/, /^\s*[❯›>]( .*)?$/, /^ctx\s/, /^\s*\[-\]\s*$/, /✘ Auto-update failed/, /^\s*⚠ /, /^\s*⏵⏵|^\s*⏸/,
  /^✻ .*· done /, /^✻ \w+ for \d/, /^\s*\/remote-control is active/, /^\s*new task\? \/clear/, /^\s*\? for shortcuts/, /^\s+◐ .*\/effort/,
  /^\[ [^\]]+ \]( \[ [^\]]+ \])*\s*$/, // the CLI's reply-chip row (the card has its own)
];
// CLI-only lines dropped anywhere in the output.
const CLI_ONLY = /^\s*▸ plugin panel hidden ·|^\s*\d+ new messages? \(ctrl\+End\)/;

// Claude's "※ recap: …" (what was done, and "Next, …" what it suggests): the latest one is
// shown above the output, split into the summary and the suggested next step.
const recapSeen = new Map(); // pane -> { sum, next }
function parseRecap(text) {
  const lines = text.split('\n');
  let i = -1;
  for (let k = lines.length - 1; k >= 0; k--) if (/^※ recap:/.test(lines[k])) { i = k; break; }
  if (i < 0) return null;
  const parts = [lines[i].replace(/^※ recap:\s*/, '')];
  for (let k = i + 1; k < lines.length && /^ {2}\S/.test(lines[k]) && !/^\s*⎿/.test(lines[k]); k++) parts.push(lines[k].trim());
  const all = parts.join(' ').replace(/\s*\(disable recaps in \/config\)\s*$/, '').replace(/\s+/g, ' ').trim();
  const m = all.match(/^(.*?)\s*\bNext(?:,|:)\s*(.+)$/);
  return m ? { sum: m[1], next: m[2].replace(/^./, c => c.toUpperCase()) } : { sum: all, next: '' };
}
$('#sheet-recap').addEventListener('click', e => { if (!e.target.closest('a')) e.currentTarget.classList.toggle('open'); });
function renderRecap() {
  const box = $('#sheet-recap');
  const r = selected && recapSeen.get(selected);
  box.hidden = !r;
  if (!r) return;
  box.querySelector('.r-sum .r-text').textContent = r.sum;
  box.querySelector('.r-next').hidden = !r.next;
  box.querySelector('.r-next .r-text').textContent = r.next;
}

// CLI bookkeeping anywhere in the output (the CLI still shows all of it): mod notices, the
// turn timer, the recap (shown in its own panel), remote-control, the CLI's chip row.
// Each drops with its indented continuation lines; runs of blank lines collapse to one.
const NOISE = [
  /^● [\w.-]+: its [\w.]+ hook was skipped/, /^● Compacted while idle/, /^※ recap:/,
  /^\s*\/remote-control is active/, /^✻ \S+ for .*· done/, /^✓ Done in /, /^\s*new task\? \/clear/,
  /✘ Auto-update failed/, /^\[ [^\]]+ \]( \[ [^\]]+ \])*\s*$/,
];
function cleanOutput(text) {
  const out = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (CLI_ONLY.test(lines[i])) continue;
    if (NOISE.some(re => re.test(lines[i]))) {
      while (i + 1 < lines.length && /^ {2,}\S/.test(lines[i + 1]) && !/^\s*⎿/.test(lines[i + 1])) i++;
      continue;
    }
    if (!lines[i].trim() && !(out.at(-1) ?? '').trim()) continue;
    out.push(lines[i]);
  }
  return out.join('\n');
}

function trimChrome(text) {
  const lines = text.split('\n');
  let end = lines.length;
  while (end > 0 && CHROME.some(re => re.test(lines[end - 1]))) end--;
  return end === 0 ? text : lines.slice(0, end).join('\n'); // never blank a screen that is all chrome
}

// History kept per agent. herdr sometimes answers with only the visible screen (Claude is
// repainting); a short read must not wipe the history the card already shows.
const OUT_KEEP = 3000;
const outSeen = new Map();
function mergeOutput(pane, next) {
  const prev = outSeen.get(pane);
  let merged = next;
  if (prev) {
    const a = prev.split('\n'), b = next.split('\n');
    if (b.length < a.length) {
      // Anchor: the first three non-blank lines of the new read, found in the old one.
      const idx = b.findIndex(l => l.trim());
      const anchor = idx < 0 ? '' : b.slice(idx, idx + 3).join('\n');
      const at = anchor.length >= 30 ? prev.lastIndexOf(anchor) : -1;
      if (at >= 0) merged = prev.slice(0, at) + b.slice(idx).join('\n');
    }
  }
  const lines = merged.split('\n');
  if (lines.length > OUT_KEEP) merged = lines.slice(-OUT_KEEP).join('\n');
  outSeen.set(pane, merged);
  return merged;
}

async function loadOutput(toBottom = false) {
  if (!selected) return;
  if (outMode === 'term') { outLoading(false); return; } // the live terminal polls on its own
  loadReply();
  loadTranscript();
  const pane = selected;
  const atBottom = stickBottom;
  // With the transcript the Reader needs only the screen (context bar, recap): one cheap read.
  const currentAgent = byPane.get(pane);
  const screenOnly = tr.pane === pane ? Array.isArray(tr.blocks) : currentAgent?.agent === 'claude';
  try {
    const { text } = await call(screenOnly ? `/api/agents/${enc(pane)}/read?lines=60&screen=1` : `/api/agents/${enc(pane)}/read?lines=1000${outSeen.has(pane) ? '&have=1' : ''}`);
    if (selected !== pane) return;
    const rc = parseRecap(text);
    if (rc) recapSeen.set(pane, rc);
    renderRecap();
    const clean = trimChrome(cleanOutput(text).trimEnd()).trimEnd();
    const next = clean ? mergeOutput(pane, clean) : (outSeen.get(pane) || t('empty'));
    const c = parseCtx(text);
    if (c) { const prev = ctxSeen.get(pane); if (!c.total && prev?.total) c.total = prev.total; ctxSeen.set(pane, c); }
    renderCtx();
    if (outEl.textContent !== next) {
      // Reading back: keep the same lines in view while new ones arrive at the end.
      const fromEnd = outEl.scrollHeight - outEl.scrollTop;
      outEl.textContent = next;
      if (!toBottom && !atBottom && outEl.dataset.pane === pane) outEl.scrollTop = outEl.scrollHeight - fromEnd;
    }
  } catch (err) { if (selected === pane) outEl.textContent = errText(err); }
  if (selected === pane) outLoading(false);
  if (toBottom || atBottom || outEl.dataset.pane !== pane) { outEl.scrollTop = outEl.scrollHeight; stickBottom = true; }
  outEl.dataset.pane = pane;
  renderReader();
  renderAsk();
}

// Loader over the output while the first read of an agent's conversation is on its way.
// Shown only if the read takes longer than a blink, so a fast answer never flashes it.
let outLoadTimer;
function outLoading(on) {
  const el = $('#out-loading');
  clearTimeout(outLoadTimer);
  if (!on) { el.hidden = true; termBox.classList.remove('loading'); return; }
  outLoadTimer = setTimeout(() => { el.hidden = false; termBox.classList.add('loading'); }, 120);
}

// Desktop: the panel fits what is left of the window below where it starts.
function placePanel() {
  if (sheet.hidden) return;
  const top = Math.max(72, sheet.getBoundingClientRect().top);
  document.documentElement.style.setProperty('--panel-top', Math.round(top) + 'px');
}
addEventListener('scroll', placePanel, { passive: true });
addEventListener('resize', placePanel);

// Name
nameInput.addEventListener('input', () => { saveBtn.hidden = nameInput.value.trim() === (byPane.get(selected)?.name || ''); });
nameInput.addEventListener('keydown', e => { if (e.key === 'Escape') { nameInput.value = byPane.get(selected)?.name || ''; saveBtn.hidden = true; } }); // then Esc closes the card
$('#name-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = nameInput.value.trim();
  if (name && name !== byPane.get(selected)?.name) rename({ name });
});
$('#sheet-suggest').addEventListener('click', e => rename({ name: e.currentTarget.dataset.value }));
$('#sheet-clear').addEventListener('click', () => rename({ clear: true }));

// ─── Crew: the names you reuse, one tap (or 1–9 while renaming) ──────────────
let crewList = [];
async function loadCrew() {
  try { crewList = (await call('/api/names')).crew || []; } catch { /* keep the last list */ }
  renderCrew();
}
// Free names first; names in use stay listed (greyed) so the crew is recognisable.
const crewOrder = () => [...crewList.filter(c => !c.inUse), ...crewList.filter(c => c.inUse)];
function crewChip(c, i, onPick, withKey) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'crew-chip' + (c.inUse ? ' taken' : '') + (c.pinned ? ' pinned' : '');
  b.disabled = c.inUse;
  b.title = c.inUse ? t('taken', c.name) : withKey && i < 9 ? t('crewKey', i + 1, c.name) : c.name;
  if (withKey && i < 9 && !c.inUse) { const k = document.createElement('kbd'); k.textContent = i + 1; b.append(k); }
  b.append(c.name);
  if (c.tags.length) { const d = document.createElement('i'); d.style.setProperty('--tag', tagColor(c.tags[0])); b.append(d); }
  b.addEventListener('click', () => onPick(c.name));
  return b;
}
function renderCrew() {
  const a = byPane.get(selected);
  const box = $('#crew');
  const naming = document.activeElement === nameInput;
  box.hidden = !a || (!!a.name && !naming) || !crewList.length;
  if (!box.hidden) {
    box.querySelector('.crew-label').textContent = t('crewTitle');
    box.querySelector('.crew-chips').replaceChildren(...crewOrder().map((c, i) => crewChip(c, i, name => rename({ name }), naming)));
  }
  // Saved names (⋯ More → Settings): pin / unpin, remove from the list.
  document.querySelector('.crew-manage').hidden = !crewList.length;
  $('#crew-manage').replaceChildren(...crewList.map(c => {
    const row = document.createElement('span');
    row.className = 'crew-item' + (c.pinned ? ' pinned' : '');
    const nm = document.createElement('span'); nm.textContent = c.name;
    const pin = document.createElement('button');
    pin.type = 'button'; pin.className = 'crew-pin';
    pin.setAttribute('aria-pressed', String(c.pinned));
    pin.title = t(c.pinned ? 'unpin' : 'pin', c.name); pin.setAttribute('aria-label', pin.title);
    pin.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>';
    pin.addEventListener('click', () => crewAction(c.pinned ? 'unpin' : 'pin', c.name));
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'crew-x'; x.textContent = '×';
    x.title = t('hideName', c.name); x.setAttribute('aria-label', x.title);
    x.addEventListener('click', () => crewAction('hide', c.name));
    row.append(pin, nm, x);
    return row;
  }));
  // New-agent dialog: tap a name to fill the field.
  const nc = $('#new-crew');
  nc.replaceChildren(...crewOrder().slice(0, 10).map((c, i) => crewChip(c, i, name => { form.elements.name.value = name; form.elements.name.focus(); }, false)));
}
async function crewAction(action, name) {
  try { crewList = (await post('/api/names', { action, name })).crew || []; toast(t({ pin: 'pinned', unpin: 'unpinned', hide: 'hidden' }[action], name)); }
  catch (err) { toast(errText(err), true); }
  renderCrew();
}
nameInput.addEventListener('focus', () => { renderCrew(); });
nameInput.addEventListener('blur', () => setTimeout(renderCrew, 150)); // after a chip click lands
nameInput.addEventListener('keydown', e => {
  // 1–9 picks a crew name while the field is empty or fully selected (a name can't start with a digit).
  if (!/^[1-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
  const all = nameInput.selectionStart === 0 && nameInput.selectionEnd === nameInput.value.length;
  if (nameInput.value && !all) return;
  const c = crewOrder()[+e.key - 1];
  if (!c || c.inUse) return;
  e.preventDefault();
  rename({ name: c.name });
});

async function rename(body) {
  const pane = selected;
  try {
    const r = await post(`/api/agents/${enc(pane)}/rename`, body);
    nameInput.value = r.name || '';
    saveBtn.hidden = true;
    nameInput.blur();
    toast(r.name ? t('saved', r.name) : t('cleared'));
    await refresh();
    loadCrew();
  } catch (err) { toast(errText(err), true); }
}

// Show on desktop: the most-used action. One tap in the header (or D on a keyboard);
// the button beams, the monitor lights up and, in the office, the worker cheers.
// Zoom does the same, then the pane fills its tab on the desktop.
const focusBtn = $('#sheet-focus');
const zoomBtn = $('#sheet-zoom');
const deskTimers = new Map();
async function showOnDesktop(target, zoom = false) {
  const pane = typeof target === 'string' ? target : selected;
  if (!pane) return;
  const path = `/api/agents/${enc(pane)}/${zoom ? 'zoom' : 'focus'}`;
  if (pane !== selected) { // from the 3D command card: no header button to animate
    try {
      await post(path); sfx('show'); toast(t(zoom ? 'zoomedToast' : 'focused', label(byPane.get(pane))));
      if (scene()) scene().wave(pane);
      if (view === 'holo') window.OrcaHolo?.clearFocus(); // job done: close the command card, back to the table
      refresh();
    }
    catch (err) { toast(errText(err), true); }
    return;
  }
  const btn = zoom ? zoomBtn : focusBtn;
  if (btn.classList.contains('busy')) return;
  clearTimeout(deskTimers.get(btn));
  btn.classList.remove('sent');
  btn.classList.add('busy');
  try {
    await post(path);
    sfx('show');
    btn.classList.remove('busy');
    void btn.offsetWidth; // restart the beam if pressed again
    btn.classList.add('sent');
    btn.querySelector('.bl').textContent = t(zoom ? 'zoomed' : 'shown');
    navigator.vibrate?.(18);
    // The button itself says it (no toast over the header); screen readers hear the label.
    if (scene()) scene().wave(pane);
    else { const tile = tiles.get(pane); tile?.classList.add('changed'); setTimeout(() => tile?.classList.remove('changed'), 1400); }
    deskTimers.set(btn, setTimeout(() => { btn.classList.remove('sent'); btn.querySelector('.bl').textContent = t(zoom ? 'zoom' : 'show'); }, 1800));
    // Job done: close the agent page once the confirmation has been seen (the worker cheers behind it).
    setTimeout(() => { if (selected === pane) closeSheet(); }, 650);
    refresh();
  } catch (err) { btn.classList.remove('busy'); toast(errText(err), true); }
}
focusBtn.addEventListener('click', () => showOnDesktop());
zoomBtn.addEventListener('click', () => showOnDesktop(undefined, true));

// ─── One-key shortcuts + the cheat sheet under the header ────────────────────
// Navigation only: no shortcut ever types into an agent (keys to agents stay explicit).
// In 3D with no agent page open, moving between agents flies the camera instead of opening.
const holoAim = () => view === 'holo' && !selected;
const goTo = pane => (holoAim() ? window.OrcaHolo?.focus(pane) : select(pane));
const current = () => (holoAim() ? window.OrcaHolo?.focused() : selected);
function stepAgent(dir) {
  if (!agents.length) return;
  const i = agents.findIndex(a => a.pane === current());
  goTo(agents[(i + dir + agents.length) % agents.length].pane);
}
function nextNeeding() {
  const need = agents.filter(a => a.status === 'blocked');
  if (!need.length) return toast(t('nobodyNeeds'));
  const i = need.findIndex(a => a.pane === current());
  goTo(need[(i + 1) % need.length].pane);
}
const SHORTCUTS = [
  ['n', 'kNew', () => $('#new').click()],
  ['b', 'kNeeds', nextNeeding],
  ['j', 'kNext', () => stepAgent(1)],
  ['k', 'kPrev', () => stepAgent(-1)],
  ['d', 'kShow', () => { const p = selected || (view === 'holo' && window.OrcaHolo?.focused()); if (p) showOnDesktop(p); }],
  ['z', 'kZoom', () => { const p = selected || (view === 'holo' && window.OrcaHolo?.focused()); if (p) showOnDesktop(p, true); }],
  ['enter', 'kOpen', () => { const p = holoAim() && window.OrcaHolo?.focused(); if (p) select(p); }],
  ['r', 'kReply', () => { if (selected) promptEl.focus(); }],
  ['t', 'kTpl', () => { if (selected) window.OrcaTemplates?.open(); }],
  ['e', 'kRename', () => { if (selected) { nameInput.focus(); nameInput.select(); } }],
  ['m', 'kMap', () => setView('map')],
  ['o', 'kOffice', () => setView('office')],
  ['i', 'kIslands', () => setView('island')],
  ['3', 'kHolo', () => setView('holo')],
  ['s', 'kSound', () => toggleSound()],
  ['/', 'kFind', () => window.OrcaPalette?.open()],
  ['?', 'kKeys', () => openShortcuts()],
];
// The list of keys (Admin → Shortcuts, or the small dialog for people without Admin).
function shortcutItems() { return [...SHORTCUTS.map(([k, label]) => [k === 'enter' ? 'Enter' : k.toUpperCase(), t(label)]), ['Esc', t('kClose')]]; }
function shortcutList() {
  const ul = document.createElement('ul');
  ul.className = 'keys-list';
  for (const [k, label] of shortcutItems()) {
    const li = document.createElement('li');
    const kb = document.createElement('kbd');
    kb.textContent = k;
    li.append(kb, el('span', null, label));
    ul.append(li);
  }
  return ul;
}
window.OrcaShortcuts = { list: shortcutList };
let keysDlg = null;
function openShortcuts() {
  if (access.admin && window.OrcaAdmin) return window.OrcaAdmin.open('shortcuts');
  if (!keysDlg) {
    keysDlg = document.createElement('dialog');
    keysDlg.className = 'keys-dialog';
    keysDlg.setAttribute('aria-labelledby', 'keys-title');
    keysDlg.addEventListener('click', e => { if (e.target === keysDlg) keysDlg.close(); });
    document.body.append(keysDlg);
  }
  const h = el('h2', null, t('adm_shortcuts'));
  h.id = 'keys-title';
  const x = el('button', 'btn ghost', t('kClose'));
  x.type = 'button';
  x.addEventListener('click', () => keysDlg.close());
  keysDlg.replaceChildren(h, el('p', 'hint', t('admShortcutsIntro')), shortcutList(), x);
  keysDlg.showModal();
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
  const hit = SHORTCUTS.find(([k]) => k === e.key.toLowerCase() || k === e.key);
  if (!hit) return;
  e.preventDefault();
  hit[2]();
});
$('#sheet-close').addEventListener('click', () => closeSheet());
scrim.addEventListener('click', () => closeSheet());

// Side panel (desktop: a column beside the reader; phone: over the agent page). Tabs: Chat (this agent's
// thread, docked from chat.js; only when chat is on), Team (links, hand-offs, messages), History, Settings.
const CTABS = ['chat', 'team', 'history', 'settings'];
let ctab = 'chat';
try { if (CTABS.includes(localStorage.getItem('orca-card-tab'))) ctab = localStorage.getItem('orca-card-tab'); } catch { /* private mode */ }
function setCtab(name) {
  if (!CTABS.includes(name)) return;
  ctab = name;
  try { localStorage.setItem('orca-card-tab', name); } catch { /* private mode */ }
  document.querySelectorAll('#sheet-extra [data-ctab]').forEach(b => { const on = b.dataset.ctab === name; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  document.querySelectorAll('#sheet-extra [data-cpanel]').forEach(s => { s.hidden = s.dataset.cpanel !== name; });
  const a = byPane.get(selected);
  if (a && name === 'history' && !$('#sheet-extra').hidden) loadHistory(a); // fresh on every look
  sideChat();
}
// The agent's chat lives in the Chat tab while it is showing; otherwise it goes back to being the team drawer.
function sideChat() {
  const C = window.OrcaChat; if (!C) return;
  const showing = sheetOpen && !$('#sheet-extra').hidden && ctab === 'chat';
  if (showing && !C.chatOn()) { setCtab('team'); return; }
  const id = showing ? C.threadOfPane(selected) : null;
  $('#cp-chat .cp-chat-none').hidden = !showing || !!id;
  if (id) { C.dock($('#cp-chat')); C.open(id, true); } else C.undock();
}
function setExtra(open, tab, remember) {
  if (tab) setCtab(tab);
  $('#sheet-extra').hidden = !open;
  $('#sheet-more').setAttribute('aria-expanded', String(open));
  $('#sheet-chat').setAttribute('aria-pressed', String(open && ctab === 'chat'));
  if (remember && !isPhone()) safeSet('orca-side', open ? '1' : '0');
  if (open && ctab === 'history' && byPane.get(selected)) loadHistory(byPane.get(selected));
  sideChat();
}
window.orcaAgentChat = pane => { if (selected !== pane) select(pane); setExtra(true, 'chat'); };
window.orcaChatClosed = () => sideChat();
setCtab(ctab);
$('#sheet-more').addEventListener('click', () => {
  const open = $('#sheet-extra').hidden;
  setExtra(open, open && ctab === 'chat' ? 'team' : null, true);
});
$('#sheet-chat').addEventListener('click', () => {
  const on = !$('#sheet-extra').hidden && ctab === 'chat';
  setExtra(!on, on ? null : 'chat', true);
});
$('#side-close').addEventListener('click', () => setExtra(false, null, true));
document.querySelectorAll('#sheet-extra [data-ctab]').forEach(b => b.addEventListener('click', () => setCtab(b.dataset.ctab)));
$('#sheet-extra .ctabs').addEventListener('keydown', e => { // arrow keys move between tabs
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const next = CTABS[(CTABS.indexOf(ctab) + d + CTABS.length) % CTABS.length];
  setCtab(next);
  $(`#sheet-extra [data-ctab="${next}"]`).focus();
});

// Keys row: fade the right edge while more keys hide off-screen.
const keysEl = $('#sheet-keys');
function fadeKeys() { keysEl.classList.toggle('scrolls', keysEl.scrollWidth - keysEl.scrollLeft - keysEl.clientWidth > 4); }
keysEl.addEventListener('scroll', fadeKeys, { passive: true });
addEventListener('resize', fadeKeys);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !selected && view === 'holo' && !document.querySelector('dialog[open]')) window.OrcaHolo?.clearFocus();
  if (e.key === 'Escape' && !selected && view === 'island' && !document.querySelector('dialog[open]')) window.OrcaIsland?.clearFocus();
  // Esc always closes the card, even mid-message (the draft is kept for next time).
  if (e.key === 'Escape' && selected && !$('#new-dialog').open && !$('#move-dialog').open && !$('#rename-dialog').open && !$('#end-dialog').open) { document.activeElement?.blur?.(); closeSheet(); }
});

// Reply
function autoGrow() { promptEl.style.height = 'auto'; promptEl.style.height = Math.min(promptEl.scrollHeight, 160) + 'px'; }
promptEl.addEventListener('input', () => { drafts.set(selected, promptEl.value); autoGrow(); });
promptEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#prompt-form').requestSubmit(); }
});
$('#prompt-form').addEventListener('submit', async e => {
  e.preventDefault();
  const text = promptEl.value.trim();
  if (!text || !selected) return;
  const pane = selected;
  const btn = $('#prompt-form .send');
  btn.disabled = true;
  try {
    await post(`/api/agents/${enc(pane)}/prompt`, { text });
    sfx('sent');
    if (selected === pane) { promptEl.value = ''; autoGrow(); }
    drafts.delete(pane);
    toast(t('sent', label(byPane.get(pane))));
    setTimeout(() => loadOutput(true), 700);
    refresh();
  } catch (err) { toast(errText(err), true); }
  finally { btn.disabled = false; }
});

// Keys — Enter is the big one; ⌃C needs a second tap within 3 s
function buildKeys() {
  const box = $('#sheet-keys');
  const ans = document.createElement('button');
  ans.type = 'button';
  ans.id = 'answer-key';
  ans.className = 'key primary answer';
  let row = $('.answer-row');
  if (!row) { row = document.createElement('div'); row.className = 'answer-row'; box.before(row); }
  row.hidden = true;
  row.replaceChildren(ans);
  ans.addEventListener('click', async () => {
    const pane = selected;
    try { await post(`/api/agents/${enc(pane)}/keys`, { key: '1' }); sfx('key'); toast(t('keySent', ans.textContent)); setTimeout(() => { loadOutput(true); refresh(); }, 600); }
    catch (err) { toast(errText(err), true); }
  });
  box.replaceChildren(...meta.keys.map(key => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'key' + (key === 'enter' ? ' primary' : '') + (key === 'ctrl+c' ? ' danger' : '');
    b.dataset.key = key;
    if (KEY_ICONS[key]) {
      b.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#${KEY_ICONS[key]}"/></svg>`;
      if (key === 'enter') { const kt = document.createElement('span'); kt.className = 'kt'; kt.textContent = keyText(key); b.append(kt); }
      b.setAttribute('aria-label', keyText(key));
    } else b.textContent = keyText(key);
    b.addEventListener('click', async () => {
      const pane = selected;
      if (key === 'ctrl+c' && !b.classList.contains('armed')) {
        b.classList.add('armed');
        toast(t('armCtrlC', label(byPane.get(pane))), true, 3000);
        setTimeout(() => b.classList.remove('armed'), 3000);
        return;
      }
      b.classList.remove('armed');
      try {
        await post(`/api/agents/${enc(pane)}/keys`, { key });
        sfx('key');
        toast(t('keySent', keyText(key)));
        setTimeout(() => { loadOutput(true); refresh(); }, 600);
      } catch (err) { toast(errText(err), true); }
    });
    return b;
  }));
}

// ─── Tags (in the sheet) ──────────────────────────────────────────────────────
async function saveTags(pane, list) {
  try { await post(`/api/agents/${enc(pane)}/tags`, { tags: list }); await refresh(); }
  catch (err) { toast(errText(err), true); }
}

// Tags: the agent's chips, then "+ tag" opens a picker over the saved tags (most used and most
// recent first). Tap one to add it; type to filter, Enter adds what you typed (new tags are saved
// for next time). A saved tag no agent uses can be forgotten with its ×.
const TAG_MAX = 6;
const TAG_OK = /^[\p{L}\p{N}_-]{1,20}$/u;
let tagEditing = null; // pane whose picker is open
const splitTags = v => v.split(/[,\s]+/).map(x => x.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
async function addTags(a, list) {
  const next = [...new Set([...a.tags, ...list])];
  if (next.length > TAG_MAX) { toast(t('tagMax'), true); return; }
  if (next.length !== a.tags.length) await saveTags(a.pane, next);
}
async function forgetTag(tag) {
  try { tagLib = (await post('/api/tags', { action: 'forget', tag })).tagLib || tagLib; toast(t('tagForgotten', tag)); $('#sheet-tags').dataset.key = ''; render(); }
  catch (e) { toast(errText(e), true); }
}
function closeTagPicker(a, commit) {
  const inp = $('#sheet-tags .tag-input');
  const typed = commit && inp ? splitTags(inp.value) : [];
  tagEditing = null;
  $('#sheet-tags').dataset.key = '';
  if (typed.length) addTags(a, typed); else render();
}

// Model (⋯ More): one chip per model this kind of agent can switch to. The lit one is the last
// choice made from a card; an agent started on another model shows none until someone picks.
let modelBusy = false;
function renderModel(a) {
  const box = $('#sheet-model');
  const list = meta.models?.[a.agent] || [];
  box.hidden = !list.length;
  if (!list.length) return;
  const locked = a.status === 'working' || a.status === 'blocked';
  const key = [a.pane, a.model, a.status, modelBusy, lang, list].join('|');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.querySelector('.model-hint').textContent = a.status === 'working' ? t('modelWait') : a.status === 'blocked' ? t('modelAsk') : a.model ? '' : t('modelUnknown');
  box.querySelector('.crew-chips').replaceChildren(...list.map(m => {
    const b = el('button', 'chip small', m);
    b.type = 'button';
    b.setAttribute('aria-pressed', String(a.model === m));
    b.disabled = locked || modelBusy;
    b.addEventListener('click', async () => {
      const pane = a.pane;
      modelBusy = true; renderModel(a);
      try {
        await post(`/api/agents/${enc(pane)}/model`, { model: m });
        const now = byPane.get(pane);
        if (now) now.model = m;
        sfx('sent');
        toast(t('modelSet', label(now || a), m[0].toUpperCase() + m.slice(1)));
        setTimeout(() => { loadOutput(true); refresh(); }, 900);
      } catch (err) { toast(errText(err), true); }
      finally { modelBusy = false; if (selected === pane && byPane.get(pane)) renderModel(byPane.get(pane)); }
    });
    return b;
  }));
}
function renderTags(a) {
  const box = $('#sheet-tags');
  const editing = tagEditing === a.pane;
  const oldInp = box.querySelector('.tag-input');
  const typed = editing && oldInp ? oldInp.value : '';
  const focused = !!oldInp && document.activeElement === oldInp;
  const key = [a.pane, a.tags.map(x => x + (tagSlots[x] ?? '')).join(','), lang, editing, editing ? tagLib.map(x => x.tag + ':' + x.n).join(',') : ''].join('|');
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const chips = a.tags.map(tag => {
    const chip = el('span', 'tag', tag);
    chip.style.setProperty('--tag', tagColor(tag));
    const x = el('button', null, '×');
    x.type = 'button';
    x.setAttribute('aria-label', t('removeTag', tag));
    x.addEventListener('click', () => saveTags(a.pane, a.tags.filter(v => v !== tag)));
    chip.append(x);
    return chip;
  });
  if (!editing) {
    const add = el('button', 'tag-add', t('addTag'));
    add.type = 'button';
    add.addEventListener('click', () => {
      tagEditing = a.pane; box.dataset.key = ''; renderTags(a);
      box.querySelector('.tag-input')?.focus();
    });
    box.replaceChildren(...chips, add);
    return;
  }

  const full = a.tags.length >= TAG_MAX;
  const picker = el('div', 'tag-picker');
  const row = el('div', 'tag-row');
  const inp = el('input', 'tag-input');
  inp.placeholder = t('tagPrompt'); inp.maxLength = 60; inp.enterKeyHint = 'done'; inp.value = typed; inp.disabled = full;
  inp.setAttribute('aria-label', t('addTag'));
  const done = el('button', 'btn small', t('tagDone'));
  done.type = 'button';
  done.addEventListener('click', () => closeTagPicker(a, true));
  row.append(inp, done);
  const head = el('p', 'tag-sughead', full ? t('tagMax') : t('tagSaved'));
  const sugs = el('div', 'tag-sugs');
  sugs.setAttribute('role', 'group'); sugs.setAttribute('aria-label', t('tagSaved'));
  const fill = () => {
    const q = splitTags(inp.value).pop() || '';
    const list = tagLib.filter(x => !a.tags.includes(x.tag) && (!q || x.tag.includes(q)))
      .sort((x, y) => (y.n - x.n) || (y.last - x.last) || x.tag.localeCompare(y.tag)).slice(0, 18);
    const items = list.map(x => {
      const wrap = el('span', 'tag sug' + (x.n ? '' : ' unused'));
      wrap.style.setProperty('--tag', tagColor(x.tag));
      const b = el('button', 'sug-add', '#' + x.tag);
      b.type = 'button'; b.disabled = full;
      b.title = x.n ? t('tagUsedBy', x.n) : '';
      b.addEventListener('pointerdown', e => e.preventDefault()); // keep the keyboard up
      b.addEventListener('click', () => { inp.value = ''; addTags(a, [x.tag]); });
      wrap.append(b);
      if (!x.n) {
        const f = el('button', 'sug-x', '×');
        f.type = 'button';
        f.setAttribute('aria-label', t('tagForget', x.tag)); f.title = f.getAttribute('aria-label');
        f.addEventListener('click', () => forgetTag(x.tag));
        wrap.append(f);
      }
      return wrap;
    });
    if (q && TAG_OK.test(q) && !tagLib.some(x => x.tag === q) && !a.tags.includes(q) && !full) {
      const nb = el('button', 'tag-add sug-new', t('tagNew', q));
      nb.type = 'button';
      nb.addEventListener('pointerdown', e => e.preventDefault());
      nb.addEventListener('click', () => { inp.value = ''; addTags(a, [q]); });
      items.push(nb);
    }
    if (!items.length) items.push(el('span', 'tag-empty', tagLib.length ? t('tagNoMatch') : t('tagNoneYet')));
    sugs.replaceChildren(...items);
  };
  inp.addEventListener('input', fill);
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const list = splitTags(inp.value);
      if (!list.length) return closeTagPicker(a, false);
      inp.value = '';
      addTags(a, list);
    }
    if (e.key === 'Escape') { e.stopPropagation(); closeTagPicker(a, false); }
  });
  fill();
  picker.append(row, head, sugs);
  box.replaceChildren(...chips, picker);
  if (focused) inp.focus();
}

// ─── Render + attention ───────────────────────────────────────────────────────
// ─── Priority strip: every agent on one line, ordered like herdr's own list ───
// Needs you → just finished (unseen) → working → idle; inside each, the latest change first.
const RANK = { blocked: 0, done: 1, working: 2, idle: 3 };
const QUEUE_MAX = 5; // the strip shows the top 5 (needs you first, then the latest change); the rest are on the Map
function renderQueue() {
  const box = $('#queue');
  box.setAttribute('aria-label', t('queueLabel'));
  const all = [...agents].sort((a, b) => (RANK[a.status] ?? 4) - (RANK[b.status] ?? 4) || (b.seq || 0) - (a.seq || 0));
  const order = all.slice(0, QUEUE_MAX), rest = all.length - order.length;
  const key = order.map(a => `${a.pane}:${a.status}:${a.name}:${a.avatar || ''}:${a.claim?.id || ''}`).join('|') + '+' + rest + lang;
  if (box.dataset.key !== key) {
    box.dataset.key = key;
    box.replaceChildren(...order.map(a => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.pane = a.pane;
      b.innerHTML = '<img class="qavatar" alt="" width="32" height="32"><i class="qdot"></i><span class="qn"></span><small class="qt"></small><b class="qwho"></b>';
      b.querySelector('.qn').textContent = a.name || suggestName(a.title) || t('unnamed');
      b.addEventListener('click', () => pick(a.pane));
      return b;
    }));
    if (rest > 0) {
      const m = document.createElement('button');
      m.type = 'button';
      m.className = 'q q-more';
      m.textContent = t('qMore', rest);
      m.title = t('qMoreTitle', rest);
      m.addEventListener('click', () => setView('map'));
      box.append(m);
    }
  }
  for (const b of box.children) {
    const a = byPane.get(b.dataset.pane);
    if (!a) continue;
    b.className = `q ${a.status}` + (a.name ? '' : ' unnamed') + (selected === a.pane ? ' on' : '');
    const face = b.querySelector('.qavatar'), src = avatarUrl(a, 64);
    if (face.dataset.src !== src) { face.dataset.src = src; face.hidden = false; face.onerror = () => { face.hidden = true; }; face.src = src; }
    b.querySelector('.qt').textContent = ago(a.since);
    const qw = b.querySelector('.qwho');
    qw.textContent = a.claim ? a.claim.initial : '';
    if (a.claim) { const [bg, ink] = whoColor(a.claim); qw.style.setProperty('--who', bg); qw.style.setProperty('--who-ink', ink); }
    b.title = `${label(a)} — ${statusText(a.status)}${a.title ? ' — ' + a.title : ''}`;
  }
}

// ─── Finished: a notice card per newly finished job, until you open or dismiss it ──
// A job counts when the server logs it (a real turn, not a blip). The first load only
// remembers what is there, so old jobs never pop up.
const lastJobSeen = new Map(); // terminal -> last job end
const notices = new Map();     // terminal -> { pane, end }
let jobsPrimed = false;
function noticeFinished(list) {
  for (const a of list) {
    const end = a.jobs?.last || 0;
    const seen = lastJobSeen.get(a.terminal);
    lastJobSeen.set(a.terminal, end);
    if (!jobsPrimed || !end || end === seen) continue;
    if (selected === a.pane) continue; // already looking at it
    if (a.claim && !isMine(a)) continue; // someone else is on it: their notice, not yours
    notices.set(a.terminal, { pane: a.pane, end });
  }
  jobsPrimed = true;
  // Notices follow the agent if it moved; drop ones whose agent is gone or open.
  for (const [term, n] of notices) {
    const a = list.find(x => x.terminal === term);
    if (!a || selected === a.pane) notices.delete(term); else n.pane = a.pane;
  }
  while (notices.size > 4) notices.delete(notices.keys().next().value);
  renderNotices();
}
function renderNotices() {
  const box = $('#finished');
  const items = [...notices.entries()].reverse(); // newest on top
  const key = items.map(([term, n]) => term + n.end).join('|') + lang;
  if (box.dataset.key === key) { for (const el of box.querySelectorAll('.fin-ago')) el.textContent = ago(+el.dataset.end); return; }
  box.dataset.key = key;
  const cards = items.map(([term, n]) => {
    const a = byPane.get(n.pane) || {};
    const card = document.createElement('article');
    card.className = 'fin';
    card.innerHTML = '<button class="fin-main" type="button"><span class="fin-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4 4 10-10"/></svg></span><span class="fin-body"><b class="fin-head"></b><small class="fin-meta"><span class="fin-ago"></span><span class="fin-took"></span></small><span class="fin-said"></span></span><span class="fin-open"></span></button><button class="fin-x" type="button"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button>';
    card.querySelector('.fin-head').textContent = t('finHead', a.name || suggestName(a.title) || t('unnamed'));
    const agoEl = card.querySelector('.fin-ago');
    agoEl.dataset.end = n.end;
    agoEl.textContent = ago(n.end);
    card.querySelector('.fin-took').textContent = a.jobs?.took ? ' · ' + t('finTook', dur(a.jobs.took)) : '';
    card.querySelector('.fin-said').textContent = a.jobs?.said || a.title || '';
    card.querySelector('.fin-open').textContent = t('finOpen');
    const x = card.querySelector('.fin-x');
    x.title = t('finDismiss'); x.setAttribute('aria-label', t('finDismiss'));
    card.querySelector('.fin-main').addEventListener('click', () => { notices.delete(term); renderNotices(); if (selected !== n.pane) select(n.pane); });
    x.addEventListener('click', () => { notices.delete(term); renderNotices(); });
    return card;
  });
  if (items.length > 1) {
    const all = document.createElement('button');
    all.type = 'button'; all.className = 'fin-all'; all.textContent = t('finAll');
    all.addEventListener('click', () => { notices.clear(); renderNotices(); });
    cards.push(all);
  }
  box.replaceChildren(...cards);
}

function render() {
  renderStatusBar();
  renderQueue();
  if (scene()) scene().update(lastData ? { ...lastData, agents } : null, { selected, lang, offline, matches });
  else renderMap();
  renderSleepingZones();
  window.OrcaAutomations?.render();
  renderSheet();
  queueDrawLinks();
}

// ─── Sound (off by default; sound.js) ────────────────────────────────────────
let prevStatus = new Map();
const sfx = name => window.OrcaSound?.play(name);
function syncSound() {
  const on = window.OrcaSound?.enabled();
  const b = $('#sound');
  b.setAttribute('aria-pressed', String(!!on));
  b.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute');
}
function toggleSound() {
  const on = !window.OrcaSound.enabled();
  window.OrcaSound.set(on);
  toast(t(on ? 'soundOn' : 'soundOff'));
  syncSound();
}
$('#sound').addEventListener('click', toggleSound);

// ─── View: map, 8-bit office or 90s islands (same data, same agent page) ─────
// Each scene's code loads only when its view is first opened (the map needs none of it);
// the 3D view also pulls three.js, and only then.
const SCENE_SRC = { office: ['/office.js', 'OrcaOffice'], island: ['/island.js', 'OrcaIsland'], holo: ['/holo.js', 'OrcaHolo'] };
const sceneLoads = {};
const scene = () => (SCENE_SRC[view] && window[SCENE_SRC[view][1]]) || null;
const pick = pane => {
  if (selected === pane) return closeSheet();
  select(pane);
};
function loadScene(name) {
  const [src, global] = SCENE_SRC[name];
  if (window[global]) return Promise.resolve(window[global]);
  return (sceneLoads[name] ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => {
      const m = window[global];
      m.onPick(pick);
      if (m.onSleepingPick) m.onSleepingPick(pane => { sleepPopoverPane = pane; renderSleepingZones(); });
      if (name === 'holo') m.onShow((pane, zoom) => showOnDesktop(pane, zoom));
      // Office tower: hovering a desk opens the same card as the map (rect = the desk on screen).
      if (name === 'office' && m.onHover) m.onHover((pane, rect) => { if (pane && rect) showPeek({ dataset: { pane }, getBoundingClientRect: () => rect, isConnected: true }); else hidePeek(); });
      resolve(m);
    };
    s.onerror = () => { delete sceneLoads[name]; reject(new Error('unreachable')); };
    document.head.append(s);
  }));
}
const viewBtn = $('#view-btn');
const VIEW_SHORT = { map: 'kMap', office: 'kOffice', island: 'kIslands', holo: 'kHolo' };
function labelView() { const w = t(VIEW_SHORT[view] || 'kMap'); $('#view-cur').textContent = w.charAt(0).toUpperCase() + w.slice(1); }
async function setView(v) {
  view = v;
  safeSet('orca-view', v);
  if (lastData) sfx('switch');
  document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === v)));
  const vb = document.querySelector(`#views [data-view="${v}"]`);
  viewBtn.querySelector('.cur use').setAttribute('href', vb.querySelector('use').getAttribute('href'));
  viewBtn.title = t('views') + ': ' + vb.querySelector('span').textContent; viewBtn.setAttribute('aria-label', viewBtn.title);
  labelView();
  mapEl.hidden = v !== 'map';
  for (const [k, [, g]] of Object.entries(SCENE_SRC)) if (k !== v) window[g]?.show(false);
  if (v !== 'map') {
    let m;
    try { m = await loadScene(v); } catch (err) { toast(errText(err), true); return; }
    if (view !== v) return; // switched again while loading
    m.show(true);
    m.update(lastData ? { ...lastData, agents } : null, { selected, lang, offline, matches });
  }
  render();
  if (v === 'map') fitMap(true);
}
// View picker: a dropdown in the header (current view's icon; menu lists all with their keys).
function viewMenu(open) {
  $('#views').hidden = !open;
  viewBtn.setAttribute('aria-expanded', String(open));
  if (open) $('#views [aria-pressed="true"]')?.focus();
}
viewBtn.addEventListener('click', e => { e.stopPropagation(); if (!$('#more-menu').hidden) moreMenu(false); viewMenu($('#views').hidden); });
document.querySelectorAll('#views button').forEach(b => b.addEventListener('click', () => { viewMenu(false); setView(b.dataset.view); viewBtn.focus(); }));
document.addEventListener('click', e => { if (!$('#views').hidden && !e.target.closest('.viewpick')) viewMenu(false); });
document.addEventListener('keydown', e => {
  if ($('#views').hidden) return;
  if (e.key === 'Escape') { e.stopImmediatePropagation(); viewMenu(false); viewBtn.focus(); }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    const items = [...document.querySelectorAll('#views button')];
    const i = items.indexOf(document.activeElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
  }
}, true);
// Warm the 3D view while the pointer heads for its button.
// ⋯ More: the occasional controls (Admin, API keys, phone alerts, theme, language) out of the header.
const moreBtn = $('#more-btn');
const menuItems = () => [...document.querySelectorAll('#more-menu button, #more-menu a')].filter(x => !x.hidden && x.offsetParent !== null);
function moreMenu(open) {
  $('#more-menu').hidden = !open;
  moreBtn.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('mm-open', open);
  if (open) menuItems()[0]?.focus();
}
// Arrow keys move through the menu items; Home/End jump to the ends.
$('#more-menu').addEventListener('keydown', e => {
  const items = menuItems(); const i = items.indexOf(document.activeElement);
  const go = n => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
  if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Home') go(0); else if (e.key === 'End') go(items.length - 1);
});
moreBtn.addEventListener('click', e => { e.stopPropagation(); viewMenu(false); moreMenu($('#more-menu').hidden); });
// Picking an item closes the menu; Language opens its own list right there instead.
document.querySelectorAll('#more-menu button:not(#lang), #more-menu a').forEach(b => b.addEventListener('click', () => moreMenu(false)));
document.addEventListener('click', e => { if (!$('#more-menu').hidden && !e.target.closest('.morepick')) moreMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#more-menu').hidden) { moreMenu(false); moreBtn.focus(); } });
const holoBtn = document.querySelector('#views [data-view="holo"]');
const warmHolo = () => loadScene('holo').then(() => import('/vendor/three/three.module.min.js')).catch(() => {});
holoBtn.addEventListener('pointerenter', warmHolo, { once: true });
holoBtn.addEventListener('focus', warmHolo, { once: true });

// An agent that needs you opens its panel by itself — unless a panel or the Routines tab
// is already open, or you closed this very question already.
function attend() {
  if (pendingPane && byPane.has(pendingPane)) { const p = pendingPane; pendingPane = null; select(p); return; }
  if (selected || !$('#routines-view').hidden) return; // never cover the Routines tab
  const a = agents.find(x => x.status === 'blocked' && dismissed.get(x.pane) !== x.since);
  if (a) select(a.pane);
}

let polling = false;
// Needs-you count in the tab title and on the installed app's icon, so a waiting agent shows from another tab.
let baseTitle = null, lastNeeds = -1;
function showNeedsCount() {
  baseTitle ??= document.title.replace(/^\(\d+\)\s*/, '');
  const n = agents.filter(a => a.status === 'blocked').length + (window.OrcaAutomations?.needs() || 0);
  if (n === lastNeeds && document.title.startsWith(n ? `(${n})` : baseTitle)) return;
  lastNeeds = n;
  document.title = n ? `(${n}) ${baseTitle}` : baseTitle;
  if (n) navigator.setAppBadge?.(n).catch(() => {}); else navigator.clearAppBadge?.().catch(() => {});
}
// The server answers 304 when nothing changed since our last copy (ETag), so most polls skip the whole redraw.
let agentsTag = '', lastFullDraw = 0;
async function fetchAgents() {
  const res = await fetch('/api/agents', { headers: agentsTag ? { 'If-None-Match': agentsTag } : {} });
  if (res.status === 304 && lastData) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || res.statusText);
  agentsTag = res.headers.get('ETag') || '';
  return body;
}
async function refresh() {
  if (polling) return;
  polling = true;
  try {
    const r = await fetchAgents();
    if (!r) { // nothing changed: keep the timers moving (elapsed bars) and the open agent's output live
      offline = false;
      if (Date.now() - lastFullDraw > 30000) { lastFullDraw = Date.now(); render(); }
      if (selected) loadOutput();
      dismissToast(t('offline'));
      return;
    }
    lastFullDraw = Date.now();
    if (!Array.isArray(r.sleeping)) { try { r.sleeping = await call('/api/agents/sleeping'); } catch { r.sleeping = []; } }
    if (SLEEP_MOCK) {
      mockSleeping ??= [{ id: 'sleep-demo', name: 'Resting agent', role: 'Demo', paneId: 'sleep-demo-pane', pid: 0, sleepingSince: new Date(Date.now() - 12 * 60000).toISOString(), wakeAt: new Date(Date.now() + 9 * 60000).toISOString() }];
      r.sleeping = mockSleeping;
    }
    lastData = r;
    offline = false;
    for (const a of r.agents) { if (a.pane === selected && a.fresh) { a.fresh = false; post(`/api/agents/${enc(a.pane)}/seen`).catch(() => {}); } a.showFresh = !!a.fresh && a.status !== 'working' && a.status !== 'blocked'; }
    const reportedSleeping = r.sleeping || [];
    for (const [pane, until] of optimisticSleepUntil) {
      if (reportedSleeping.some(a => a.paneId === pane)) optimisticSleepUntil.delete(pane);
      else if (Date.now() > until) optimisticSleepUntil.delete(pane);
      else { const local = sleeping.find(a => a.paneId === pane); if (local) reportedSleeping.push(local); }
    }
    sleeping = reportedSleeping;
    const activeAgents = r.agents.filter(a => a.state !== 'sleeping' && !sleeping.some(s => s.paneId === a.pane));
    if (scene()) scene().update({ ...r, agents: activeAgents }, { selected, lang, offline, matches });
    // Sounds for what changed since the last look: a chime when someone needs you, a flourish when one finishes.
    if (lastData) for (const a of r.agents) {
      const was = prevStatus.get(a.pane);
      if (was && was !== a.status) { if (a.status === 'blocked') sfx('needs'); else if (a.status === 'done' || (was === 'working' && a.status === 'idle')) sfx('done'); }
    }
    prevStatus = new Map(r.agents.map(a => [a.pane, a.status]));
    if (r.me) me = r.me;
    if (r.people) people = r.people;
    noticeTakeovers(r.agents);
    noticeFinished(r.agents);
    agents = activeAgents;
    tabs = r.tabs || [];
    workspaces = r.workspaces || [];
    tagSlots = r.tagColors || {};
    tagLib = r.tagLib || [];
    if (r.access) { access = r.access; syncShellLock(); }
    renderJournalBadge(r.journal);
    chatCounts = r.chat || { room: null, byPane: {} };
    if (!orderPending) mapOrder = r.mapOrder || [];
    links = r.links || []; handoffs = r.handoffs || []; msgCounts = r.msgs || {}; talk = r.talk || [];
    window.OrcaBrowserAsks?.(r.browserAsks);
    if (r.now) clockSkew = r.now - Date.now();
    byPane = new Map(agents.map(a => [a.pane, a]));
    window.OrcaAutomations?.update(r.automations);
    for (const [pane, since] of dismissed) if (byPane.get(pane)?.since !== since) dismissed.delete(pane);
    render();
    showNeedsCount();
    attend();
    window.OrcaChat?.update();
    if (selected) loadOutput();
    dismissToast(t('offline'));
  } catch {
    offline = true;
    agentsTag = ''; // back online: take a full copy, never a 304
    if (scene()) scene().update(null, { offline });
    toast(t('offline'), true);
  }
  finally { polling = false; }
}

window.addEventListener('hashchange', () => {
  const p = decodeURIComponent(location.hash.slice(1));
  if (p.startsWith('chat-')) return; // chat.js opens those
  if (p && p !== selected) { pendingPane = p; attend(); }
});
navigator.serviceWorker?.addEventListener('message', e => {
  if (e.data?.type === 'open' && !String(e.data.pane || '').startsWith('chat-')) { pendingPane = e.data.pane; attend(); }
});

// ─── Links: who depends on whom, who talks to whom, and the hand-offs you approve ──
// The server keeps links by terminal and sends them by pane. depends: `to` waits on `from`.
// A hand-off is offered when `from` finishes; nothing reaches `to` until someone taps Send.
const linksOf = pane => links.filter(l => l.from === pane || l.to === pane);
const relationOf = (l, pane) => (l.kind === 'talk' ? 'talk' : l.kind === 'reports' ? (l.from === pane ? 'reportsTo' : 'leads') : l.to === pane ? 'waitsOn' : 'feeds');
const otherOf = (l, pane) => (l.from === pane ? l.to : l.from);
const handoffsFor = pane => handoffs.filter(h => h.to === pane || h.from === pane);

function tileLinkBadge(a) {
  const hand = handoffs.some(h => h.to === a.pane);
  const ups = links.filter(l => l.kind === 'depends' && l.to === a.pane).map(l => byPane.get(l.from)).filter(u => u && (u.status === 'working' || u.status === 'blocked'));
  const n = msgCounts[a.pane]?.n || 0;
  const parts = [];
  let aria = '';
  if (hand) { parts.push('↪'); aria += ' — ' + t('handBadge'); }
  else if (ups.length) { parts.push('⧗ ' + label(ups[0])); aria += ' — ' + t('tWaits', label(ups[0])); }
  if (n) { parts.push('✉' + n); aria += ' — ' + t('tMsgs', n); }
  const c = chatCounts.byPane?.[a.pane]?.unread || 0;
  if (c) { parts.push(t('chatShort', c)); aria += ' — ' + t('tChat', c); }
  return { text: parts.length ? ' · ' + parts.join(' ') : '', hand, aria };
}

// Map lines: an arrow from the agent that feeds to the one that waits (depends), a dotted
// line between agents that talk. Orange while a hand-off waits. Drawn over the map only.
const SVGNS = 'http://www.w3.org/2000/svg';
const linkSvg = $('#link-lines');
const workEl = $('.work');
let drawQueued = false;
function queueDrawLinks() { if (drawQueued) return; drawQueued = true; requestAnimationFrame(() => { drawQueued = false; drawLinks(); }); }
addEventListener('resize', queueDrawLinks);
// Where the line from a rect's centre towards (tx, ty) leaves the rect.
function edgePoint(r, tx, ty) {
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2, dx = tx - cx, dy = ty - cy;
  if (!dx && !dy) return [cx, cy];
  const s = Math.min(dx ? (r.w / 2) / Math.abs(dx) : Infinity, dy ? (r.h / 2) / Math.abs(dy) : Infinity);
  return [cx + dx * s, cy + dy * s];
}
function drawLinks() {
  const g = linkSvg.querySelector('g');
  if (view !== 'map' || mapEl.hidden || !links.length) { g.replaceChildren(); linkSvg.hidden = true; return; }
  linkSvg.hidden = false;
  const base = workEl.getBoundingClientRect();
  const rectOf = pane => {
    const el = tiles.get(pane);
    if (!el || !el.isConnected) return null;
    const b = el.getBoundingClientRect();
    return b.width ? { x: b.left - base.left, y: b.top - base.top, w: b.width, h: b.height } : null;
  };
  const paths = [];
  const talkOf = talkByLink();
  const now = Date.now() + clockSkew;
  for (const l of links) {
    const A = rectOf(l.from), B = rectOf(l.to);
    if (!A || !B) continue;
    let [x1, y1] = edgePoint(A, B.x + B.w / 2, B.y + B.h / 2);
    let [x2, y2] = edgePoint(B, A.x + A.w / 2, A.y + A.h / 2);
    let cx, cy;
    if (Math.hypot(x2 - x1, y2 - y1) < 48) {
      // Neighbours: an arc between them — depends over the top, talk underneath — so both show.
      const top = l.kind !== 'talk';
      const [L, R] = A.x <= B.x ? [A, B] : [B, A];
      const pL = [L.x + L.w * 0.72, top ? L.y : L.y + L.h], pR = [R.x + R.w * 0.28, top ? R.y : R.y + R.h];
      [[x1, y1], [x2, y2]] = L === A ? [pL, pR] : [pR, pL];
      cx = (x1 + x2) / 2; cy = top ? Math.min(y1, y2) - 34 : Math.max(y1, y2) + 34;
    } else {
      // A gentle curve (talk bends the other way, so a pair with both links shows two lines).
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const bend = Math.min(40, len * 0.18) * (l.kind === 'talk' ? -1 : 1);
      cx = mx - ((y2 - y1) / len) * bend; cy = my + ((x2 - x1) / len) * bend;
    }
    const hand = l.kind !== 'talk' && handoffs.some(h => h.from === l.from && h.to === l.to);
    const hot = selected && (l.from === selected || l.to === selected);
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
    p.setAttribute('class', `lk ${l.kind}` + (hand ? ' hand' : '') + (hot ? ' hot' : '') + (selected && !hot ? ' faint' : ''));
    if (l.kind !== 'talk') p.setAttribute('marker-end', hand ? 'url(#arrow-hand)' : l.kind === 'reports' ? 'url(#arrow-lead)' : 'url(#arrow)');
    paths.push(p);
    const tk = talkOf.get(l.id);
    if (tk) {
      // Talking: the line flows from the last sender for a while, a count sits on the curve,
      // and a dot travels the line when a new message passes (once per message).
      const fwd = tk.lastFrom === l.from;
      if (now - tk.lastAt < TALK_LIVE_MS) p.classList.add('live', fwd ? 'fwd' : 'rev');
      const mx = 0.25 * x1 + 0.5 * cx + 0.25 * x2, my = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
      paths.push(talkBadge(tk, mx, my, hot, selected && !hot));
      const key = tk.a + '|' + tk.b;
      const seen = talkSeen.get(key);
      if (seen !== undefined && tk.lastAt > seen && !reduceMotion.matches) talkDot(p.getAttribute('d'), fwd);
      talkSeen.set(key, tk.lastAt);
    }
  }
  linkSvg.setAttribute('width', base.width); linkSvg.setAttribute('height', base.height);
  g.replaceChildren(...paths);
}

// ─── Agents talking: live line, count badge, a dot per new message ─────────────
const TALK_LIVE_MS = 90e3;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const talkSeen = new Map(); // pair -> lastAt already shown (first sight seeds it, no dot)
const dotLayer = document.createElementNS(SVGNS, 'g');
dotLayer.setAttribute('class', 'lk-dots');
linkSvg.appendChild(dotLayer);
// One line per pair carries the talk: the talk link if there is one, else the first.
function talkByLink() {
  const out = new Map();
  if (!talk.length) return out;
  const byPair = new Map(talk.map(x => [x.a + '|' + x.b, x]));
  const taken = new Set();
  for (const pass of ['talk', 'reports', 'depends']) {
    for (const l of links) {
      if (l.kind !== pass) continue;
      const key = [l.from, l.to].sort().join('|');
      if (taken.has(key) || !byPair.has(key)) continue;
      taken.add(key);
      out.set(l.id, byPair.get(key));
    }
  }
  return out;
}
function talkBadge(tk, x, y, hot, faint) {
  const g = document.createElementNS(SVGNS, 'g');
  g.setAttribute('class', 'lk-badge' + (tk.queued ? ' queued' : '') + (hot ? ' hot' : '') + (faint ? ' faint' : ''));
  g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  g.setAttribute('role', 'button');
  g.setAttribute('tabindex', '0');
  const tip = t('tTalk', label(byPane.get(tk.lastFrom)), label(byPane.get(tk.lastTo)), tk.n, ago(tk.lastAt)) + (tk.queued ? t('tTalkQueued', tk.queued) : '');
  g.setAttribute('aria-label', tip + ' — ' + t('tTalkOpen'));
  const title = document.createElementNS(SVGNS, 'title');
  title.textContent = tip;
  const txt = String(tk.n > 99 ? '99+' : tk.n);
  const w = 14 + txt.length * 7;
  const r = document.createElementNS(SVGNS, 'rect');
  r.setAttribute('x', -w / 2); r.setAttribute('y', -10); r.setAttribute('width', w); r.setAttribute('height', 20); r.setAttribute('rx', 10);
  const tx = document.createElementNS(SVGNS, 'text');
  tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('dy', '0.35em');
  tx.textContent = txt;
  g.append(title, r, tx);
  // Opens the receiver of the last message; its sheet lists the messages (when you may act on it).
  const open = () => { location.hash = encodeURIComponent(tk.lastTo); };
  g.addEventListener('click', open);
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  return g;
}
function talkDot(d, fwd) {
  const c = document.createElementNS(SVGNS, 'circle');
  c.setAttribute('r', 4.5);
  c.setAttribute('class', 'lk-dot');
  const m = document.createElementNS(SVGNS, 'animateMotion');
  m.setAttribute('path', d);
  m.setAttribute('dur', '1.4s');
  m.setAttribute('fill', 'freeze');
  m.setAttribute('calcMode', 'linear');
  m.setAttribute('keyPoints', fwd ? '0;1' : '1;0');
  m.setAttribute('keyTimes', '0;1');
  m.setAttribute('begin', 'indefinite');
  c.appendChild(m);
  dotLayer.appendChild(c);
  try { m.beginElement(); } catch {}
  setTimeout(() => c.remove(), 1600);
}

// Panel: hand-off cards, the agent's links, add a link, recent messages.
const linksEl = $('#sheet-links');
const linkForm = $('#link-add');
const handNotes = new Map(); // hand-off id -> draft note (kept across refreshes)
let linksAutoOpened = null;
function renderLinks(a) {
  const mine = linksOf(a.pane);
  const hands = handoffsFor(a.pane);
  const key = JSON.stringify([a.pane, lang, mine, hands.map(h => [h.id, h.end]), mine.map(l => { const o = byPane.get(otherOf(l, a.pane)); return [label(o), o?.status]; }), agents.map(x => x.pane + label(x)).join(), msgCounts[a.pane]]);
  if (linksEl.dataset.key === key) return;
  linksEl.dataset.key = key;
  // A waiting hand-off opens the section by itself (once per offer).
  if (hands.length && linksAutoOpened !== hands[0].id + hands[0].end) { linksAutoOpened = hands[0].id + hands[0].end; setExtra(true, 'team'); }
  const tn = $('#sheet-extra [data-ctab="team"] .ctab-n');
  tn.textContent = mine.length ? String(mine.length) : '';
  tn.title = mine.length ? t('linksN', mine.length) : '';
  const lh = $('#sheet-extra [data-ctab="team"] .lhand');
  lh.hidden = !hands.length; lh.textContent = t('handBadge');
  $('#sheet-more').classList.toggle('dot', hands.length > 0); // the hand-off badge sits inside ⋯

  // Hand-off cards
  $('#handoff-box').replaceChildren(...hands.map(h => {
    const up = byPane.get(h.from), down = byPane.get(h.to);
    const card = el('div', 'handoff');
    card.append(el('p', 'h-title', t('handTitle', label(up))));
    if (h.said) card.append(el('p', 'h-said', h.said));
    card.append(el('p', 'h-q', t('handTo', label(down))));
    const note = el('textarea', 'h-note');
    note.rows = 1; note.maxLength = 1000; note.placeholder = t('handNote', label(down));
    note.value = handNotes.get(h.id) || '';
    note.addEventListener('input', () => handNotes.set(h.id, note.value));
    const row = el('div', 'h-row');
    const sendB = el('button', 'btn small primary', t('handSend', label(down)));
    sendB.type = 'button';
    sendB.addEventListener('click', () => handoffAction(h, 'send', note.value, sendB));
    const skip = el('button', 'btn small ghost', t('handDismiss'));
    skip.type = 'button';
    skip.addEventListener('click', () => handoffAction(h, 'dismiss', '', skip));
    row.append(sendB, skip);
    card.append(note, row);
    return card;
  }));

  // Link rows
  const list = $('#link-list');
  if (!mine.length) list.replaceChildren(el('li', 'link-none', t('linkNone')));
  else list.replaceChildren(...mine.map(l => {
    const o = byPane.get(otherOf(l, a.pane));
    const rel = relationOf(l, a.pane);
    const li = el('li', 'link-row ' + rel);
    li.append(el('span', 'l-rel', t({ waitsOn: 'relWaitsOn', feeds: 'relFeeds', talk: 'relTalk', reportsTo: 'relReportsTo', leads: 'relLeads' }[rel])));
    const go = el('button', 'l-name ' + (o?.status || ''));
    go.type = 'button';
    go.append(el('i', 'l-dot'), el('span', 'l-who', label(o)), el('small', 'l-st', o ? statusText(o.status) : ''));
    go.addEventListener('click', () => o && select(o.pane));
    li.append(go);
    const x = el('button', 'icon-btn l-x');
    x.type = 'button';
    x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    x.title = t('linkRemove', label(o)); x.setAttribute('aria-label', x.title);
    x.addEventListener('click', () => removeLink(l));
    li.append(x);
    return li;
  }));

  // Agent picker (keeps the current choice across refreshes)
  const sel = linkForm.elements.other;
  const keep = sel.value;
  const others = agents.filter(x => x.pane !== a.pane);
  sel.replaceChildren(new Option(t('linkPick'), ''), ...others.map(x => new Option(label(x) + (x.name ? '' : ` (${shortPane(x.pane)})`), x.pane)));
  if ([...sel.options].some(o => o.value === keep)) sel.value = keep;
  linkForm.hidden = !others.length;
  if (!others.length && !mine.length) list.replaceChildren(el('li', 'link-none', t('linkNoOthers')));
  linkForm.querySelector('.la-me').textContent = label(a);
  linkSays();

  const n = msgCounts[a.pane]?.n || 0;
  $('#link-msgs .mcount').textContent = n ? ` · ${n}` : '';
  if ($('#link-msgs').open) loadMessages(a.pane);
}

async function handoffAction(h, action, note, btn) {
  btn.disabled = true;
  try {
    const r = await post('/api/handoffs', { id: h.id, action, note });
    handNotes.delete(h.id);
    const down = byPane.get(h.to);
    if (action === 'send') toast(r.queued ? t('handQueued', label(down)) : t('handSent', label(down)));
    handoffs = handoffs.filter(x => x.id !== h.id);
    render();
  } catch (e) { toast(errText(e), true); btn.disabled = false; }
}

async function removeLink(l) {
  try { await post('/api/links/delete', { id: l.id }); links = links.filter(x => x.id !== l.id); handoffs = handoffs.filter(x => x.id !== l.id); toast(t('linkRemoved')); render(); }
  catch (e) { toast(errText(e), true); }
}

// The sentence under the picker says what the link will do, in plain words.
function linkSays() {
  const a = byPane.get(selected);
  const o = byPane.get(linkForm.elements.other.value);
  const box = linkForm.querySelector('.la-says');
  const rel = linkForm.elements.rel.value;
  box.textContent = a && o ? t('says' + rel[0].toUpperCase() + rel.slice(1), label(a), label(o)) : '';
  box.hidden = !box.textContent;
}
linkForm.elements.rel.addEventListener('change', linkSays);
linkForm.elements.other.addEventListener('change', linkSays);
linkForm.addEventListener('submit', async e => {
  e.preventDefault();
  const a = byPane.get(selected);
  const other = linkForm.elements.other.value;
  if (!a || !other) { linkForm.elements.other.focus(); return; }
  const rel = linkForm.elements.rel.value;
  const body = {
    talk: { kind: 'talk', from: a.pane, to: other }, waitsOn: { kind: 'depends', from: other, to: a.pane }, feeds: { kind: 'depends', from: a.pane, to: other },
    reportsTo: { kind: 'reports', from: a.pane, to: other }, leads: { kind: 'reports', from: other, to: a.pane },
  }[rel];
  const btn = linkForm.querySelector('button');
  btn.disabled = true;
  try {
    const r = await post('/api/links', body);
    links = [...links, { id: r.id, ...body }];
    linkForm.elements.other.value = '';
    toast(t('linkAdded', label(byPane.get(other))));
    render();
  } catch (err) { toast(errText(err), true); }
  finally { btn.disabled = false; }
});

let msgsFor = { pane: null, key: '' };
async function loadMessages(pane) {
  const key = pane + ':' + (msgCounts[pane]?.n || 0) + ':' + (msgCounts[pane]?.queued || 0) + lang;
  if (msgsFor.key === key) return;
  msgsFor = { pane, key };
  let list = [];
  try { list = (await call(`/api/agents/${enc(pane)}/messages`)).messages || []; } catch { msgsFor.key = ''; return; }
  if (selected !== pane) return;
  const ol = $('#link-msgs .mlist');
  if (!list.length) { ol.replaceChildren(el('li', 'm-none', t('msgNone'))); return; }
  ol.replaceChildren(...list.slice().reverse().map(m => {
    const li = el('li', 'm-row ' + (m.out ? 'out' : 'in') + ' ' + m.via + ' ' + m.state);
    const who = m.via === 'intro' ? t('msgIntro') : (m.via === 'handoff' ? t('msgHandoff') + ' · ' : '') + (m.out ? '→ ' : '← ') + (m.other ? label(m.other) : '?');
    const head = el('p', 'm-head');
    head.append(el('b', null, who), el('span', 'm-ago', ago(m.at)));
    if (m.state !== 'sent') head.append(el('span', 'm-state', t(m.state === 'queued' ? 'msgQueued' : 'msgFailed')));
    li.append(head, el('p', 'm-text', m.text));
    return li;
  }));
}
$('#link-msgs').addEventListener('toggle', () => { if ($('#link-msgs').open && selected) { msgsFor.key = ''; loadMessages(selected); } });

// ─── Shells, terminal and the shell confirmation ──────────────────────────────
const shellUnlocked = () => (access.shell?.unlockedUntil || 0) > Date.now();
function syncShellLock() { /* hook for future countdown chrome; access already carries the state */ }

// ── Confirmation before any shell: a real shell types into this computer as you. ──
const shellDialog = $('#shell-dialog');
let shellAfter = null;
async function openShellConfirm(after = null) {
  try { access.shell = await call('/api/shell/state'); } catch { /* use cached */ }
  if (shellUnlocked()) { if (after) after(); return; }
  shellAfter = after;
  const mins = Math.round((access.shell.unlockMs || 900000) / 60000);
  $('#shell-title').textContent = t('shellConfirmTitle');
  $('#shell-sub').textContent = t('shellConfirmSub', mins);
  $('#shell-go').textContent = t('shellConfirmGo');
  $('#shell-msg').textContent = '';
  if (!shellDialog.open) shellDialog.showModal();
  $('#shell-cancel').focus(); // the safe choice has focus
}
$('#shell-go').addEventListener('click', async () => {
  try {
    access.shell = await post('/api/shell/unlock', { confirm: true });
    toast(t('shellConfirmed', Math.round((access.shell.unlockMs || 900000) / 60000)));
    shellDialog.close();
    const a = shellAfter; shellAfter = null; if (a) a();
  } catch (e) { $('#shell-msg').textContent = errText(e); }
});
$('#shell-cancel').addEventListener('click', () => { shellAfter = null; shellDialog.close(); });

// ── Terminal (xterm mirror of a shell pane) ──
const termView = $('#term-view');
let term = null, termPane = null, termPoll = null, termLast = '', termBusy = false;
function ensureTerm() {
  if (term) return term;
  term = new window.Terminal({
    fontFamily: '"JetBrains Mono", ui-monospace, monospace', fontSize: 12, cursorBlink: true, scrollback: 0,
    theme: termTheme(),
  });
  term.open($('#term-host'));
  term.onData(d => { if (termPane) post(`/api/term/${enc(termPane)}/input`, { text: d }).catch(() => {}); });
  return term;
}
function termTheme() {
  const dark = termScheme() === 'dark';
  return dark
    ? { background: '#0b0e14', foreground: '#e6e6e6', cursor: '#ff8a3d' }
    : { background: '#f7f8fa', foreground: '#1a1a1a', cursor: '#d2691e' };
}
async function openTerminal(pane) {
  if (!shellUnlocked()) { openShellConfirm(() => openTerminal(pane)); return; }
  termPane = pane; termLast = '';
  ensureTerm();
  try { term.options.theme = termTheme(); } catch { /* older xterm */ }
  term.reset();
  const where = (tabs.flatMap(tb => tb.panes).find(p => p.pane === pane) || {});
  $('#term-name').textContent = t('shellTile') + ' · ' + shortPane(pane);
  $('#term-where').textContent = where.cwd || '';
  termView.hidden = false;
  document.body.classList.add('term-open');
  // Zoom the pane to the full window so the mirror is wide/readable (splits are ~40 cols).
  await post(`/api/term/${enc(pane)}/zoom`, { on: true }).catch(() => {});
  await new Promise(r => setTimeout(r, 400)); // let the shell reflow to the new size
  await pollTerm();
  if (termPoll) clearInterval(termPoll);
  termPoll = setInterval(() => { if (!document.hidden && !termView.hidden) pollTerm(); }, 450);
  setTimeout(() => term.focus(), 50);
}
async function pollTerm() {
  if (termBusy || !termPane) return;
  termBusy = true;
  try {
    const r = await call(`/api/term/${enc(termPane)}`);
    const cols = Math.max(20, r.cols || 80), rows = Math.max(10, r.rows || 40);
    if (term.cols !== cols || term.rows !== rows) { try { term.resize(cols, rows); } catch { /* */ } }
    if (typeof r.text === 'string' && r.text !== termLast) {
      termLast = r.text;
      term.write('\x1b[2J\x1b[3J\x1b[H' + r.text.replace(/\r?\n/g, '\r\n'));
    }
  } catch (e) {
    if (e.message === 'shell_locked') { closeTerminal(); openShellConfirm(() => openTerminal(termPane)); }
    else if (e.message === 'not_yours' || e.message === 'gone') { closeTerminal(); toast(errText(e), true); }
  } finally { termBusy = false; }
}
function closeTerminal() {
  if (termPoll) { clearInterval(termPoll); termPoll = null; }
  if (termPane) post(`/api/term/${enc(termPane)}/zoom`, { on: false }).catch(() => {}); // restore the split
  termView.hidden = true;
  document.body.classList.remove('term-open');
  termPane = null;
}
$('#term-back').addEventListener('click', closeTerminal);
$('#term-lock').addEventListener('click', async () => { try { await post('/api/shell/lock'); access.shell.unlockedUntil = 0; } catch { /* */ } closeTerminal(); toast(t('lockNow')); });
$('#term-show').hidden = true;
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !termView.hidden) { e.stopImmediatePropagation(); closeTerminal(); } }, true);

// ─── Memory: RAM per agent and in total, collapsible at the bottom of the page ──
// The summary (agents total, machine, swap, meter) stays visible when closed, so it
// polls either way; the server caches 10 s. Numbers arrive in kB.
const MEM_POLL_MS = 15000;
const memEl = $('#mem');
let memData = null, memBusy = false;
const fmtKB = kb => kb == null ? '—' : kb >= 1048576 ? `${(kb / 1048576).toFixed(1)} GB` : `${Math.round(kb / 1024)} MB`;
const memLevel = frac => frac >= 0.9 ? 'crit' : frac >= 0.8 ? 'warn' : '';

function renderMemory() {
  if (!memData) return;
  const { agents: rows, total, machine } = memData;
  const used = machine.memTotal ? machine.memUsed / machine.memTotal : 0;
  const swap = machine.swapTotal ? machine.swapUsed / machine.swapTotal : 0;
  const fig = (text, level) => { const s = document.createElement('span'); s.className = 'mem-fig' + (level ? ' ' + level : ''); s.textContent = text; return s; };
  $('#mem-figs').replaceChildren(
    fig(t('memAgents', fmtKB(total.pss)), ''),
    fig(t('memMachine', fmtKB(machine.memUsed), fmtKB(machine.memTotal)), memLevel(used)),
    ...(machine.swapTotal ? [fig(t('memSwap', fmtKB(machine.swapUsed), fmtKB(machine.swapTotal)), memLevel(swap))] : []),
  );
  const pct = kb => machine.memTotal ? `${Math.min(100, (kb / machine.memTotal) * 100).toFixed(1)}%` : '0%';
  $('#mem-agents-bar').style.width = pct(Math.min(total.pss, machine.memUsed));
  $('#mem-other-bar').style.width = pct(Math.max(0, machine.memUsed - total.pss));
  memEl.classList.toggle('warn', memLevel(used) === 'warn');
  memEl.classList.toggle('crit', memLevel(used) === 'crit');

  const max = Math.max(1, ...rows.map(r => r.pss || 0));
  const list = $('#mem-list');
  if (!rows.length) { const li = document.createElement('li'); li.className = 'mem-empty'; li.textContent = t('memEmpty'); list.replaceChildren(li); return; }
  list.replaceChildren(...rows.map(r => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mem-row';
    const label = r.name || t('unnamed');
    b.setAttribute('aria-label', t('memOpen', label) + ' — ' + (r.pss == null ? t('memNone') : fmtKB(r.pss)));
    const name = document.createElement('span'); name.className = 'mem-name'; name.textContent = label;
    const kind = document.createElement('span'); kind.className = 'mem-kind'; kind.textContent = r.agent + (r.procs ? ' · ' + t('memProcs', r.procs) : '');
    const bar = document.createElement('span'); bar.className = 'mem-bar';
    const fill = document.createElement('i'); fill.style.width = `${((r.pss || 0) / max) * 100}%`; bar.append(fill);
    const val = document.createElement('span'); val.className = 'mem-val'; val.textContent = r.pss == null ? t('memNone') : fmtKB(r.pss);
    b.append(name, kind, bar, val);
    if (r.swap >= 51200) { const sw = document.createElement('span'); sw.className = 'mem-swap'; sw.textContent = t('memSwapped', fmtKB(r.swap)); b.append(sw); }
    b.addEventListener('click', () => select(r.pane));
    li.append(b);
    return li;
  }));
}

async function loadMemory() {
  if (memBusy) return;
  memBusy = true;
  try { memData = await call('/api/memory'); renderMemory(); } catch { /* offline: keep the last numbers */ }
  finally { memBusy = false; }
}
memEl.open = safeGet('orca-mem') === 'open';
memEl.addEventListener('toggle', () => { safeSet('orca-mem', memEl.open ? 'open' : 'closed'); if (memEl.open) loadMemory(); });
loadMemory();
setInterval(() => { if (!document.hidden) loadMemory(); }, MEM_POLL_MS);

// ─── i18n apply, theme ────────────────────────────────────────────────────────
function applyLang() {
  if (typeof labelTermBtn === 'function' && $('#term-theme')) labelTermBtn();
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  fillDialog();
  labelView();
  renderMemory();
  render();
  document.dispatchEvent(new Event('operio-orca:lang'));
}
// Language menu (lang-boot.js). Alerts follow the app's language, so update them before reloading.
window.orcaLangMenu($('#lang'), lang, async code => {
  if (pushSupported() && Notification.permission === 'granted') {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) await post('/api/push/subscribe', { subscription: sub.toJSON(), lang: code }).catch(() => {});
  }
});

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const tv = $('#theme-val'); if (tv) tv.textContent = t(theme === 'light' ? 'mmLight' : 'mmDark');
  document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#F4F4F5' : '#0A0A0A';
}
applyTheme(document.documentElement.dataset.theme || 'dark');
// Card terminal: its own light/dark, so it can be read in either app theme.
const termScheme = () => document.documentElement.dataset.term || document.documentElement.dataset.theme || 'dark';
function labelTermBtn() {
  const b = $('#term-theme');
  const l = t(termScheme() === 'light' ? 'termDark' : 'termLight');
  b.title = l; b.setAttribute('aria-label', l);
}
$('#term-theme').addEventListener('click', () => {
  const next = termScheme() === 'light' ? 'dark' : 'light';
  // Matching the app theme again = follow it from now on.
  if (next === document.documentElement.dataset.theme) { delete document.documentElement.dataset.term; safeSet('orca-term', ''); }
  else { document.documentElement.dataset.term = next; safeSet('orca-term', next); }
  labelTermBtn();
  if (live.term) try { live.term.options.theme = termTheme(); } catch { /* */ }
});
labelTermBtn();
$('#theme').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  safeSet('herdr-theme', next);
  applyTheme(next);
  labelTermBtn();
});

// ─── New agent dialog ────────────────────────────────────────────────────────
const dialog = $('#new-dialog');
const form = $('#new-form');

const KIND_LABEL = k => t('kind' + k.charAt(0).toUpperCase() + k.slice(1)) || k;
const KIND_MARK = { claude: 'C', hermes: 'H', opencode: 'O', agy: 'A', codex: 'X', gemini: 'G', ollama: 'L', shell: '$' };
function radio(name, value, checked, inner, cls) {
  const l = document.createElement('label');
  l.className = cls;
  l.innerHTML = `<input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}>${inner}`;
  return l;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function fillModels() {
  const kind = form.querySelector('input[name="kind"]:checked')?.value || 'claude';
  const list = meta.models?.[kind] || [];
  const group = $('#model-group');
  group.hidden = !list.length;
  const prev = form.querySelector('input[name="model"]:checked')?.value ?? safeGet('orca-new-model') ?? '';
  const pick = list.includes(prev) ? prev : '';
  $('#model-seg').replaceChildren(
    radio('model', '', pick === '', `<span class="sg-name">${esc(t('modelDefault'))}</span><small>${esc(t('modelDefaultHint'))}</small>`, 'sg'),
    ...list.map(m => radio('model', m, pick === m, `<span class="sg-name">${esc(kind === 'ollama' ? m : m.charAt(0).toUpperCase() + m.slice(1))}</span><small>${esc(T.en['md_' + m] ? t('md_' + m) : '')}</small>`, 'sg')));
  fillAccounts(kind);
}
// Account picker: only when this kind has more than its default login.
function accountLabel(a) { return a.id === 'default' ? (a.label ? `${a.label} · ${t('accDefault')}` : t('accDefault')) : a.label; }
function fillAccounts(kind) {
  const list = (meta.accounts || []).filter(a => (a.kinds || [a.kind]).includes(kind));
  const sel = form.elements.account;
  $('#account-group').hidden = !(list.length > 1 || (list.length === 1 && list[0].id !== 'default'));
  const prev = sel.value;
  sel.replaceChildren(...list.map(a => new Option(accountLabel(a) + (a.signedIn ? '' : ` (${t('accNeedsSignIn')})`), a.id)));
  if (list.some(a => a.id === prev)) sel.value = prev;
}
function fillDialog() {
  const prevKind = form.querySelector('input[name="kind"]:checked')?.value || safeGet('orca-new-kind') || 'claude';
  const kinds = meta.kinds || [];
  let pickKind = kinds.includes(prevKind) ? prevKind : kinds[0];
  if (clientView && pickKind === 'shell') pickKind = kinds.find(k => k !== 'shell') || pickKind; // the picker is hidden
  $('#kind-grid').replaceChildren(...kinds.map(k => radio('kind', k, k === pickKind,
    `<span class="kc-mark" data-k="${k}" aria-hidden="true">${KIND_MARK[k] || k[0].toUpperCase()}</span><span class="kc-text"><span class="kc-name">${esc(KIND_LABEL(k))}</span><small>${esc(t('kd_' + k))}</small></span>`, 'kc')));
  fillModels();
  $('#folders').replaceChildren(...meta.folders.map(f => new Option(f, f)));
  const cur = form.elements.folder.value;
  $('#folder-chips').replaceChildren(...meta.folders.map(f => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fchip'; b.textContent = f.replace(/^~\/?/, '~/').replace(/^~\/$/, '~');
    b.setAttribute('aria-pressed', String(f === cur));
    b.addEventListener('click', () => { form.elements.folder.value = f; syncFolderChips(); });
    return b;
  }));
  const tab = form.elements.tab;
  const prevTab = tab.value || 'new';
  tab.replaceChildren(new Option(t('newTab'), 'new'),
    ...meta.tabs.map(x => new Option(t('inTab', (meta.workspaces.length > 1 ? wsName(x.ws, meta.workspaces) + ' / ' : '') + (x.label || t('tab', x.number))), x.id, false, x.id === prevTab)));
}
function syncFolderChips() {
  const v = form.elements.folder.value.trim();
  [...$('#folder-chips').children].forEach((b, i) => b.setAttribute('aria-pressed', String(meta.folders[i] === v)));
}
form.elements.folder.addEventListener('input', syncFolderChips);
form.addEventListener('change', e => {
  if (e.target.name === 'kind') { safeSet('orca-new-kind', e.target.value); fillModels(); }
  if (e.target.name === 'model') safeSet('orca-new-model', e.target.value);
});

$('#new').addEventListener('click', async () => {
  try { meta = { ...meta, ...(await call('/api/meta')) }; } catch { /* keep last meta */ }
  form.reset();
  form.elements.folder.value = meta.folders[0] || '~';
  fillDialog();
  dialog.showModal();
  form.elements.name.focus();
  loadCrew();
});
form.querySelectorAll('[value="cancel"]').forEach(b => b.addEventListener('click', () => dialog.close()));
form.addEventListener('submit', async e => {
  e.preventDefault();
  const submit = form.querySelector('[type="submit"]');
  const body = Object.fromEntries(new FormData(form));
  // A shell needs a fresh confirmation first, then submit.
  if (body.kind === 'shell' && !shellUnlocked()) { dialog.close(); openShellConfirm(() => { dialog.showModal(); form.requestSubmit(); }); return; }
  submit.disabled = true;
  submit.textContent = t('starting');
  try {
    const r = await post('/api/agents/new', body);
    dialog.close();
    if (r.shell) { await refresh(); openTerminal(r.pane); return; }
    toast(r.blocked ? t('startedBlocked', body.name) : t('started', body.name), false, r.blocked ? 6000 : 2500);
    meta = { ...meta, ...(await call('/api/meta').catch(() => ({}))) };
    pendingPane = r.pane;
    await refresh();
  } catch (err) {
    if (err.message === 'shell_locked') { dialog.close(); openShellConfirm(() => { dialog.showModal(); form.requestSubmit(); }); }
    else toast(errText(err), true);
  }
  finally { submit.disabled = false; submit.textContent = t('start'); }
});

// ─── Peek: hover card on a map tile (desktop pointer only) ───────────────────
// Everything the tile is too small to say: kind and model, folder, place, the task, the last
// reply, jobs, context and who is on it. Opens after a short rest, never on touch.
const peekEl = $('#peek');
const canHover = matchMedia('(hover: hover) and (pointer: fine)');
let peekPane = null, peekTimer = 0, peekAnchor = null;
function peekRow(k, v, cls = '') {
  if (!v) return null;
  const r = document.createElement('div');
  r.className = 'pk-row ' + cls;
  const dt = document.createElement('span'); dt.className = 'pk-k'; dt.textContent = t(k);
  const dd = document.createElement('span'); dd.className = 'pk-v'; dd.textContent = v;
  r.append(dt, dd);
  return r;
}
function fillPeek(tile) {
  const pane = tile.dataset.pane;
  const a = byPane.get(pane);
  const kids = [];
  const head = document.createElement('div');
  head.className = 'pk-head';
  const nm = document.createElement('strong'); nm.className = 'pk-name';
  const st = document.createElement('span');
  if (a) {
    nm.textContent = a.name || suggestName(a.title) || t('unnamed');
    st.className = 'pk-st ' + a.status;
    const time = ago(a.since);
    st.textContent = statusText(a.status) + (time ? ' · ' + time : '');
  } else {
    nm.textContent = t('shellTile'); st.className = 'pk-st'; st.textContent = '';
  }
  head.append(nm, st);
  kids.push(head);
  if (a) {
    const ctx = ctxSeen.get(pane);
    kids.push(
      peekRow('pk_task', a.title, 'wrap'),
      peekRow('pk_last', a.jobs?.said ? '✓ ' + a.jobs.said : '', 'wrap clamp'),
      peekRow('pk_kind', clientView ? '' : KIND_LABEL(a.agent || '') + (a.model ? ' · ' + a.model.charAt(0).toUpperCase() + a.model.slice(1) : '')),
      peekRow('pk_folder', clientView ? '' : a.cwd, 'mono'),
      peekRow('pk_place', placeName(a.tab)),
      peekRow('pk_jobs', a.jobs?.n ? String(a.jobs.n) + (a.jobs.took ? ' · ' + t('jobTook', dur(a.jobs.took)) : '') : ''),
      peekRow('pk_ctx', ctx && !clientView ? ctx.pct + '%' + (ctx.used && ctx.total ? ` (${ctx.used} / ${ctx.total})` : '') : ''),
      peekRow('pk_with', a.claim?.name || ''),
    );
    if (a.tags?.length) {
      const tg = document.createElement('div'); tg.className = 'pk-tags';
      for (const x of a.tags) { const i = document.createElement('span'); i.textContent = x; i.style.setProperty('--tag', tagColor(x)); tg.append(i); }
      kids.push(tg);
    }
  }
  const foot = document.createElement('p'); foot.className = 'pk-foot';
  foot.textContent = a ? (tile.nodeType ? t('pk_open') : t('pk_openScene')) + ' · D ' + t('kShow') : t('pk_shell');
  kids.push(foot);
  peekEl.replaceChildren(...kids.filter(Boolean));
  peekEl.className = 'peek' + (a ? ' ' + a.status : '') + (peekEl.classList.contains('in') ? ' in' : '');
}
function placePeek(tile) {
  const r = tile.getBoundingClientRect();
  const w = peekEl.offsetWidth, h = peekEl.offsetHeight, m = 10;
  const clampY = y => Math.min(Math.max(m, y), innerHeight - h - m);
  let x, y;
  if (r.right + m + w <= innerWidth - m) { x = r.right + m; y = clampY(r.top); }        // right of the tile
  else if (r.left - m - w >= m) { x = r.left - m - w; y = clampY(r.top); }              // left of it
  else {                                                                                  // below, else above
    x = Math.min(Math.max(m, r.left), innerWidth - w - m);
    y = r.bottom + m + h <= innerHeight - m ? r.bottom + m : clampY(r.top - m - h);
  }
  peekEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}
function showPeek(tile) {
  if (sheetOpen && isPhone()) return;
  peekPane = tile.dataset.pane;
  peekAnchor = tile;
  fillPeek(tile);
  peekEl.hidden = false;
  placePeek(tile);
  requestAnimationFrame(() => peekEl.classList.add('in'));
}
function hidePeek() {
  clearTimeout(peekTimer);
  peekPane = null;
  peekEl.classList.remove('in');
  peekEl.hidden = true;
}
mapEl.addEventListener('pointerover', e => {
  if (!canHover.matches || e.pointerType !== 'mouse') return;
  const tile = e.target.closest('.tile[data-pane]');
  if (!tile || tile.dataset.pane === peekPane) return;
  clearTimeout(peekTimer);
  // Moving between tiles while one is open: switch at once; from rest: wait a beat.
  peekTimer = setTimeout(() => showPeek(tile), peekPane ? 0 : 380);
});
mapEl.addEventListener('pointerout', e => {
  const to = e.relatedTarget?.closest?.('.tile[data-pane]');
  if (to && mapEl.contains(to)) return;
  hidePeek();
});
mapEl.addEventListener('pointerdown', hidePeek);
addEventListener('scroll', hidePeek, { passive: true });
addEventListener('keydown', hidePeek);
// Keep an open card current as the poll brings news.
setInterval(() => {
  if (!peekPane || peekEl.hidden) return;
  // A map tile is looked up again (it can be rebuilt); a scene's anchor object is kept as is.
  const tile = peekAnchor?.nodeType ? mapEl.querySelector(`.tile[data-pane="${CSS.escape(peekPane)}"]`) : peekAnchor;
  if (tile && byPane.has(peekPane)) { fillPeek(tile); placePeek(tile); } else hidePeek();
}, 1000);

// ─── Drag and drop on the map: move agents and shells between tabs/workspaces ──
// Mouse: drag after a few pixels. Touch: long-press, then drag (a quick swipe still scrolls).
// Drop on a card of another tab → beside it (right or below, by where you drop);
// on a card of the same tab → swap places; on a tab → added to it; on the dock → new tab
// in a workspace, or a new workspace. herdr keeps the process running; the id may change.
var drag = null;          // var: render() may read it before this line runs. { pane, tile, x0, y0, pointerId, touch, armed, ghost, timer, target }
let dragClickBlock = false;
const DND_SLOP = 6, DND_HOLD = 380;
const dockEl = (() => {
  const d = document.createElement('div');
  d.id = 'dnd-dock'; d.className = 'dnd-dock'; d.hidden = true;
  document.body.append(d);
  return d;
})();
function dndCls(pane) {
  if (!drag?.armed) return '';
  if (drag.pane === pane) return ' dragging';
  const tg = drag.target;
  return tg?.kind === 'pane' && tg.pane === pane ? ' drop-' + tg.how : '';
}
const tabOfPane = pane => tabs.find(tb => tb.panes.some(p => p.pane === pane));
function paneLabel(pane) { const a = byPane.get(pane); return a ? label(a) : t('shellTile'); }
function fillDock() {
  const own = tabOfPane(drag.pane);
  const ws = [...workspaces].sort((a, b) => (a.id === own?.ws) - (b.id === own?.ws)); // other workspaces first
  const chip = (drop, text, icon) => `<button type="button" class="dnd-chip" data-drop="${drop}"><svg class="ic" aria-hidden="true"><use href="#${icon}"/></svg><span>${esc(text)}</span></button>`;
  dockEl.innerHTML = `<p class="dnd-hint">${esc(t('dndHint'))}</p><div class="dnd-chips">` +
    ws.map(w => chip('tab:' + w.id, t('dndNewTab', wsName(w.id)), 'i-plus')).join('') +
    chip('workspace', t('dndNewWs'), 'i-map') + '</div>';
}
function startDrag() {
  drag.armed = true;
  hidePeek();
  if (drag.touch && navigator.vibrate) navigator.vibrate(12);
  const r = drag.tile.getBoundingClientRect();
  const g = drag.tile.cloneNode(true);
  g.className = drag.tile.className + ' dnd-ghost';
  g.removeAttribute('id'); g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { left: '0', top: '0', width: Math.min(r.width, 240) + 'px', height: Math.min(r.height, 110) + 'px' });
  drag.dx = Math.min(drag.x0 - r.left, Math.min(r.width, 240) - 12);
  drag.dy = Math.min(drag.y0 - r.top, Math.min(r.height, 110) - 12);
  document.body.append(g);
  drag.ghost = g;
  drag.tile.classList.add('dragging');
  document.body.classList.add('dnd-on');
  fillDock();
  dockEl.hidden = false;
  requestAnimationFrame(() => dockEl.classList.add('in'));
  moveGhost(drag.x, drag.y);
  autoScroll();
}
function moveGhost(x, y) { drag.ghost.style.transform = `translate(${Math.round(x - drag.dx)}px, ${Math.round(y - drag.dy)}px) rotate(-1.5deg)`; }
function findTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const chip = el.closest('.dnd-chip');
  if (chip) return { kind: 'dock', drop: chip.dataset.drop, el: chip };
  const own = tabOfPane(drag.pane);
  const tile = el.closest('.tile[data-pane]');
  if (tile && mapEl.contains(tile) && tile.dataset.pane !== drag.pane && !tile.classList.contains('locked')) {
    const other = tabOfPane(tile.dataset.pane);
    if (other && own && other.id === own.id) return { kind: 'pane', pane: tile.dataset.pane, how: 'swap', el: tile };
    const r = tile.getBoundingClientRect();
    const rx = (x - r.left) / r.width, ry = (y - r.top) / r.height;
    return { kind: 'pane', pane: tile.dataset.pane, how: rx - 0.5 > ry - 0.5 ? 'right' : 'down', el: tile };
  }
  const block = el.closest('.tabblock[data-tab]');
  if (block && mapEl.contains(block) && block.dataset.tab !== own?.id) return { kind: 'tab', tab: block.dataset.tab, el: block };
  return null;
}
function paintTarget(tg) {
  const old = drag.target;
  if (old?.el === tg?.el && old?.how === tg?.how) return;
  if (old?.el) { old.el.classList.remove('drop-swap', 'drop-right', 'drop-down', 'drop-into', 'drop-on'); delete old.el.dataset.dropLabel; }
  drag.target = tg;
  if (!tg) return;
  if (tg.kind === 'pane') { tg.el.classList.add('drop-' + tg.how); tg.el.dataset.dropLabel = t(tg.how === 'swap' ? 'dndSwap' : tg.how === 'right' ? 'dndRight' : 'dndBelow'); }
  else if (tg.kind === 'tab') { tg.el.classList.add('drop-into'); tg.el.dataset.dropLabel = t('dndInto'); }
  else tg.el.classList.add('drop-on');
}
// Near the top of the window, or just above the dock, the page scrolls. Never while the finger
// is on the dock itself, so the page can't slide a dock button under a resting finger.
function autoScroll() {
  if (!drag?.armed) return;
  const edge = 56, y = drag.y;
  const dockTop = dockEl.hidden ? innerHeight : dockEl.getBoundingClientRect().top;
  let v = 0;
  if (y < edge) v = -(edge - y) / 5;
  else if (y < dockTop && y > dockTop - edge) v = (y - (dockTop - edge)) / 5;
  if (v) { scrollBy(0, Math.max(-12, Math.min(12, v))); paintTarget(findTarget(drag.x, drag.y)); }
  requestAnimationFrame(autoScroll);
}
function endDrag(drop) {
  if (!drag) return;
  clearTimeout(drag.timer);
  const d = drag;
  if (d.armed) {
    const tg = d.target;
    paintTarget(null);
    d.ghost?.remove();
    d.tile.classList.remove('dragging');
    document.body.classList.remove('dnd-on');
    dockEl.classList.remove('in');
    dockEl.hidden = true;
    dragClickBlock = true;
    setTimeout(() => { dragClickBlock = false; }, 0);
    drag = null;
    if (drop && tg) dropOn(d.pane, tg);
    return;
  }
  drag = null;
}
async function dropOn(pane, tg) {
  let body, where;
  if (tg.kind === 'pane') {
    body = tg.how === 'swap' ? { mode: 'swap', target: tg.pane } : { mode: 'beside', target: tg.pane, dir: tg.how };
    where = paneLabel(tg.pane);
  } else if (tg.kind === 'tab') { body = { mode: 'split', tab: tg.tab }; where = placeName(tg.tab); }
  else if (tg.drop === 'workspace') { body = { mode: 'workspace' }; where = t('dndNewWs'); }
  else { const ws = tg.drop.slice(4); body = { mode: 'tab', workspace: ws }; where = t('dndNewTab', wsName(ws)); }
  const name = paneLabel(pane);
  const tile = tiles.get(pane);
  tile?.classList.add('moving');
  try {
    const r = await post(`/api/agents/${enc(pane)}/move`, body);
    if (r.pane !== pane) {
      if (drafts.has(pane)) { drafts.set(r.pane, drafts.get(pane)); drafts.delete(pane); }
      if (dismissed.has(pane)) { dismissed.set(r.pane, dismissed.get(pane)); dismissed.delete(pane); }
      if (selected === pane) { selected = r.pane; history.replaceState(null, '', '#' + enc(r.pane)); }
    }
    sfx('switch');
    toast(body.mode === 'swap' ? t('dndSwapped', name, where) : t('moved', name, where));
    meta = { ...meta, ...(await call('/api/meta').catch(() => ({}))) };
    await refresh();
  } catch (err) { toast(errText(err), true); }
  finally { tile?.classList.remove('moving'); }
}
mapEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || drag) return;
  const tile = e.target.closest('.tile[data-pane]');
  if (!tile || tile.classList.contains('locked')) return;
  const touch = e.pointerType !== 'mouse';
  drag = { pane: tile.dataset.pane, tile, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pointerId: e.pointerId, touch, armed: false, target: null };
  if (touch) drag.timer = setTimeout(() => { if (drag && !drag.armed) startDrag(); }, DND_HOLD);
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.armed) {
    const far = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > (drag.touch ? 10 : DND_SLOP);
    if (!far) return;
    if (drag.touch) { endDrag(false); return; } // moved before the hold: it's a scroll
    startDrag();
  }
  e.preventDefault();
  moveGhost(e.clientX, e.clientY);
  paintTarget(findTarget(e.clientX, e.clientY));
});
addEventListener('pointerup', e => { if (drag && e.pointerId === drag.pointerId) endDrag(true); });
addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.pointerId) endDrag(false); });
// While dragging on a touch screen the page must not scroll under the finger.
addEventListener('touchmove', e => { if (drag?.armed || bdrag?.armed) e.preventDefault(); }, { passive: false });
mapEl.addEventListener('contextmenu', e => { if (drag) e.preventDefault(); });
mapEl.addEventListener('click', e => { if (dragClickBlock) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && drag?.armed) { e.stopPropagation(); endDrag(false); } }, true);
mapEl.addEventListener('dragstart', e => e.preventDefault()); // no native image/link drag

// ─── Reorder the map: drag a tab box by its header ────────────────────────────
// Mouse: drag after a few pixels. Touch: long-press the header. Drop on another box: before it
// (left half) or after it (right half). The order is ORCA's own (herdr can't reorder), saved
// on the server so every device shows the same map. Admins only.
var bdrag = null; // { block, tab, x0, y0, x, y, pointerId, touch, armed, ghost, timer, target }
function bTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  const b = el?.closest?.('.tabblock[data-tab]');
  if (!b || b === bdrag.block || !mapEl.contains(b)) return null;
  const r = b.getBoundingClientRect();
  return { el: b, side: x - r.left < r.width / 2 ? 'before' : 'after' };
}
function bPaint(tg) {
  const old = bdrag.target;
  if (old?.el === tg?.el && old?.side === tg?.side) return;
  old?.el.classList.remove('bdrop-before', 'bdrop-after');
  bdrag.target = tg;
  tg?.el.classList.add('bdrop-' + tg.side);
}
function bStart() {
  bdrag.armed = true;
  hidePeek();
  if (bdrag.touch && navigator.vibrate) navigator.vibrate(12);
  const r = bdrag.block.getBoundingClientRect();
  const w = Math.min(r.width, 300), h = Math.min(r.height, 150);
  const g = bdrag.block.cloneNode(true);
  g.classList.add('bdnd-ghost'); g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { width: w + 'px', height: h + 'px' });
  bdrag.dx = Math.min(bdrag.x0 - r.left, w - 16); bdrag.dy = Math.min(bdrag.y0 - r.top, 24);
  document.body.append(g);
  bdrag.ghost = g;
  bdrag.block.classList.add('bdragging');
  document.body.classList.add('dnd-on');
  bMove();
  bScroll();
}
function bMove() { bdrag.ghost.style.transform = `translate(${Math.round(bdrag.x - bdrag.dx)}px, ${Math.round(bdrag.y - bdrag.dy)}px) rotate(-1deg)`; }
function bScroll() {
  if (!bdrag?.armed) return;
  const edge = 56, y = bdrag.y;
  const v = y < edge ? -(edge - y) / 5 : y > innerHeight - edge ? (y - (innerHeight - edge)) / 5 : 0;
  if (v) { scrollBy(0, Math.max(-12, Math.min(12, v))); bPaint(bTarget(bdrag.x, bdrag.y)); }
  requestAnimationFrame(bScroll);
}
let bdragJustEnded = false;
function bEnd(drop) {
  if (!bdrag) return;
  clearTimeout(bdrag.timer);
  const d = bdrag;
  if (d.armed) {
    const tg = d.target;
    bPaint(null);
    d.ghost?.remove();
    d.block.classList.remove('bdragging');
    document.body.classList.remove('dnd-on');
    bdrag = null;
    bdragJustEnded = true; setTimeout(() => { bdragJustEnded = false; }, 0); // the click after a drag is not a fold
    if (drop && tg) saveOrder(d.tab, tg.el.dataset.tab, tg.side);
    return;
  }
  bdrag = null;
}
async function saveOrder(tab, target, side) {
  const ids = [...mapEl.children].map(b => b.dataset?.tab).filter(Boolean).filter(id => id !== tab);
  const at = ids.indexOf(target);
  if (at < 0) return;
  ids.splice(side === 'after' ? at + 1 : at, 0, tab);
  const before = mapOrder;
  mapOrder = ids; orderPending = true;
  renderMap(); fitMap(true);
  try {
    const r = await post('/api/map/order', { order: ids });
    mapOrder = r.mapOrder || ids;
    sfx('switch');
    toast(t('orderSaved'));
  } catch (err) { mapOrder = before; renderMap(); toast(errText(err), true); }
  finally { orderPending = false; }
}
mapEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || bdrag || drag || !access.admin) return;
  const head = e.target.closest('.tabhead');
  if (!head || e.target.closest('.trename, .tmface')) return;
  const block = head.closest('.tabblock[data-tab]');
  if (!block) return;
  const touch = e.pointerType !== 'mouse';
  bdrag = { block, tab: block.dataset.tab, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pointerId: e.pointerId, touch, armed: false, target: null };
  if (touch) bdrag.timer = setTimeout(() => { if (bdrag && !bdrag.armed) bStart(); }, DND_HOLD);
});
addEventListener('pointermove', e => {
  if (!bdrag || e.pointerId !== bdrag.pointerId) return;
  bdrag.x = e.clientX; bdrag.y = e.clientY;
  if (!bdrag.armed) {
    if (Math.hypot(e.clientX - bdrag.x0, e.clientY - bdrag.y0) <= (bdrag.touch ? 10 : DND_SLOP)) return;
    if (bdrag.touch) { bEnd(false); return; }
    bStart();
  }
  e.preventDefault();
  bMove();
  bPaint(bTarget(e.clientX, e.clientY));
});
addEventListener('pointerup', e => { if (bdrag && e.pointerId === bdrag.pointerId) bEnd(true); });
addEventListener('pointercancel', e => { if (bdrag && e.pointerId === bdrag.pointerId) bEnd(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && bdrag?.armed) { e.stopPropagation(); bEnd(false); } }, true);

// ─── Rename a workspace and/or a tab (pencil on a tab's header, admins only) ──
const renameDialog = $('#rename-dialog');
const renameForm = $('#rename-form');
let renameTab = null;
function openRename(tabId) {
  const tb = tabs.find(x => x.id === tabId);
  if (!tb) return;
  renameTab = tabId;
  const w = workspaces.find(x => x.id === tb.ws);
  renameForm.elements.ws.value = w?.label || '';
  renameForm.elements.ws.placeholder = wsName(tb.ws);
  renameForm.elements.tab.value = tb.label || '';
  renameForm.elements.tab.placeholder = tabName(tabId);
  renameDialog.showModal();
  renameForm.elements.ws.select();
}
renameForm.querySelector('[value="cancel"]').addEventListener('click', () => renameDialog.close());
renameForm.addEventListener('submit', async e => {
  e.preventDefault();
  const tb = tabs.find(x => x.id === renameTab);
  if (!tb) return renameDialog.close();
  const wsNew = renameForm.elements.ws.value.trim(), tabNew = renameForm.elements.tab.value.trim();
  const w = workspaces.find(x => x.id === tb.ws);
  const jobs = [];
  if (wsNew && wsNew !== (w?.label || '')) jobs.push(post(`/api/workspaces/${enc(tb.ws)}/rename`, { label: wsNew }));
  if (tabNew && tabNew !== (tb.label || '')) jobs.push(post(`/api/tabs/${enc(tb.id)}/rename`, { label: tabNew }));
  if (!jobs.length) return renameDialog.close();
  const submit = renameForm.querySelector('[type="submit"]');
  submit.disabled = true; submit.textContent = t('rnSaving');
  try {
    await Promise.all(jobs);
    renameDialog.close();
    toast(t('rnDone', `${wsNew || wsName(tb.ws)} / ${tabNew || tabName(tb.id)}`));
    meta = { ...meta, ...(await call('/api/meta').catch(() => ({}))) };
    await refresh();
  } catch (err) { toast(errText(err), true); }
  finally { submit.disabled = false; submit.textContent = t('rnSave'); }
});

// ─── Move dialog ──────────────────────────────────────────────────────────────
// Destinations grouped by workspace: a new tab there, or beside an existing tab's panes;
// last, a new workspace. The agent keeps running; it comes back with a new pane id.
const moveDialog = $('#move-dialog');
const moveForm = $('#move-form');

function fillMove(a) {
  const sel = moveForm.elements.to;
  const groups = meta.workspaces.map(w => {
    const g = document.createElement('optgroup');
    g.label = wsName(w.id, meta.workspaces);
    // Each option names its workspace: a closed phone select shows only the option text.
    g.append(new Option(`${g.label} / ${t('moveNewTab')}`, 'tab:' + w.id));
    for (const x of meta.tabs.filter(tb => tb.ws === w.id && tb.id !== a.tab)) {
      g.append(new Option(`${g.label} / ${t('moveBeside', x.label || t('tab', x.number))}`, 'split:' + x.id));
    }
    return g;
  });
  sel.replaceChildren(...groups, new Option(t('moveNewWs'), 'workspace'));
  // Default: a new tab in the first other workspace (the usual reason to move).
  const ws = wsOf(a.tab);
  const other = meta.workspaces.find(w => w.id !== ws);
  sel.value = other ? 'tab:' + other.id : 'workspace';
  moveForm.elements.label.value = a.name || '';
  // Moving the only pane of the only tab closes that workspace: say so before it happens.
  const own = tabs.find(tb => tb.id === a.tab);
  const last = (own?.panes.length ?? 1) <= 1 && tabs.filter(tb => tb.ws === ws).length <= 1;
  const warn = $('#move-last');
  warn.hidden = !last;
  if (last) warn.textContent = t('moveLast', wsName(ws));
  syncMoveLabel();
}
function syncMoveLabel() { $('#move-label').hidden = moveForm.elements.to.value !== 'workspace'; }
moveForm.elements.to.addEventListener('change', syncMoveLabel);

$('#sheet-move').addEventListener('click', async () => {
  const a = byPane.get(selected);
  if (!a) return;
  try { meta = { ...meta, ...(await call('/api/meta')) }; } catch { /* keep last meta */ }
  $('#move-title').textContent = t('moveTitle', label(a));
  fillMove(a);
  moveDialog.showModal();
  moveForm.elements.to.focus();
});
moveForm.querySelector('[value="cancel"]').addEventListener('click', () => moveDialog.close());
moveForm.addEventListener('submit', async e => {
  e.preventDefault();
  const from = selected;
  const a = byPane.get(from);
  if (!a) return moveDialog.close();
  const to = moveForm.elements.to.value;
  const opt = moveForm.elements.to.selectedOptions[0];
  const [mode, ...rest] = to.split(':');
  const target = rest.join(':');
  const body = mode === 'split' ? { mode, tab: target } : mode === 'tab' ? { mode, workspace: target } : { mode, label: moveForm.elements.label.value.trim() };
  const where = mode === 'workspace' ? (body.label || label(a)) : opt.textContent;
  const submit = moveForm.querySelector('[type="submit"]');
  submit.disabled = true;
  submit.textContent = t('moving');
  try {
    const r = await post(`/api/agents/${enc(from)}/move`, body);
    moveDialog.close();
    // Same agent, new pane id: carry the draft and keep its panel open.
    if (drafts.has(from)) { drafts.set(r.pane, drafts.get(from)); drafts.delete(from); }
    if (dismissed.has(from)) { dismissed.set(r.pane, dismissed.get(from)); dismissed.delete(from); }
    if (selected === from) { selected = r.pane; history.replaceState(null, '', '#' + enc(r.pane)); }
    toast(t('moved', label(a), where));
    meta = { ...meta, ...(await call('/api/meta').catch(() => ({}))) };
    await refresh();
  } catch (err) { toast(errText(err), true); }
  finally { submit.disabled = false; submit.textContent = t('move'); }
});

// ─── LLM keys (header): API keys for the agents in ~/.config/operio-orca/llm.env ─────
// The server only ever returns names and the last 4 characters. Apply = `operio-orca llm
// apply`: a herdr restart, refused (409 with the names) while any agent works or asks.
// A manager (dialog or view) whose content can also live inside the Admin page. mount() moves
// its content into Admin and loads it; unmount() puts it back where it came from.
function orcaEmbeddable(home, wrap, refresh) {
  let on = false;
  return {
    get on() { return on; },
    mount(host) { host.append(wrap); on = true; return refresh(); },
    unmount() { if (on) { home.append(wrap); on = false; } },
  };
}

const llmDlg = $('#llm-dialog');
let llmKeys = [], llmDemo = false, llmFile = '~/.config/operio-orca/llm.env';
function renderLlm() {
  const ul = $('#llm-list');
  $('#llm-intro').textContent = t('llmIntro', llmFile);
  ul.replaceChildren(...(llmKeys.length ? llmKeys.map(k => {
    const li = el('li', 'llm-row');
    li.append(el('code', null, k.name), el('span', 'llm-hint', k.hint));
    const rm = el('button', 'btn small', t('llmRemove'));
    rm.type = 'button';
    rm.setAttribute('aria-label', t('llmRemoveOf', k.name));
    rm.addEventListener('click', async () => {
      rm.disabled = true;
      try { llmKeys = (await post('/api/llm/unset', { name: k.name })).keys || []; toast(t('llmRemoved', k.name)); renderLlm(); }
      catch (err) { rm.disabled = false; toast(errText(err), true); }
    });
    li.append(rm);
    return li;
  }) : [el('li', 'llm-empty', t(llmDemo ? 'llmDemo' : 'llmNone'))]));
  for (const x of llmDlg.querySelectorAll('input, .primary, #llm-apply')) x.disabled = llmDemo;
}
async function loadLlm() {
  try { const r = await call('/api/llm'); llmKeys = r.keys || []; llmDemo = !!r.demo; if (r.file) llmFile = r.file; }
  catch (err) { toast(errText(err), true); return false; }
  $('#llm-form').reset();
  renderLlm();
  return true;
}
async function openLlm() { if (await loadLlm()) llmDlg.showModal(); }
const llmEmbed = orcaEmbeddable(llmDlg, $('#llm-form'), loadLlm);
const llmForm = $('#llm-form');
window.OrcaKeys = {
  open: openLlm, mount: h => llmEmbed.mount(h), unmount: () => llmEmbed.unmount(),
  isDirty: () => ['name', 'value'].some(name => !!llmForm.elements.namedItem(name)?.value),
  discard: () => llmForm.reset(),
};
$('#llm-btn').addEventListener('click', openLlm);
$('#llm-form [value=cancel]').addEventListener('click', () => llmDlg.close());
document.addEventListener('operio-orca:lang', () => { if (llmDlg.open || llmEmbed.on) renderLlm(); }); // the intro and list are drawn here, not by data-i18n
$('#llm-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target;
  const fd = new FormData(f);
  const name = String(fd.get('name') || '').trim().toUpperCase();
  const value = String(fd.get('value') || '');
  const btn = f.querySelector('.primary');
  btn.disabled = true;
  try {
    llmKeys = (await post('/api/llm/set', { name, value })).keys || [];
    f.reset();
    toast(t('llmSaved', name));
    renderLlm();
  } catch (err) { toast(errText(err), true); }
  finally { btn.disabled = llmDemo; }
});
$('#llm-apply').addEventListener('click', async () => {
  const b = $('#llm-apply');
  b.disabled = true;
  b.textContent = t('llmApplying');
  try {
    const res = await fetch('/api/llm/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const j = await res.json().catch(() => ({}));
    if (res.status === 409 && j.error === 'busy') toast(t('llmBusy', (j.agents || []).join(', ')), true, 7000);
    else if (!res.ok) toast(errText(new Error(j.error || 'generic')), true);
    else {
      const key = { restarted: 'llmApplied', not_running: 'llmNotRunning', not_managed: 'llmNotManaged' }[j.result] || 'llmApplied';
      toast(t(key), j.result === 'not_managed', 7000);
      if (j.result === 'restarted') { sfx('sent'); setTimeout(refresh, 1500); }
    }
  } catch { toast(t('offline'), true); }
  finally { b.disabled = llmDemo; b.textContent = t('llmApply'); }
});

// ─── Phone alerts (Web Push) ─────────────────────────────────────────────────
function b64ToBytes(b64) {
  const s = atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, c => c.charCodeAt(0));
}
const pushSupported = () => window.isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function syncBell() {
  let on = false;
  if (pushSupported()) {
    const reg = await navigator.serviceWorker.ready;
    on = !!(await reg.pushManager.getSubscription()) && Notification.permission === 'granted';
  }
  $('#bell').setAttribute('aria-pressed', String(on));
}

$('#bell').addEventListener('click', async () => {
  if (!pushSupported()) return toast(t('alertsNeedHttps'), true, 6000);
  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  try {
    if (existing && Notification.permission === 'granted') {
      await post('/api/push/unsubscribe', { endpoint: existing.endpoint }).catch(() => {});
      await existing.unsubscribe();
      toast(t('alertsOff'));
    } else {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') return toast(t('alertsDenied'), true, 6000);
      if (!meta.vapidKey) meta = { ...meta, ...(await call('/api/meta')) };
      const sub = existing || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(meta.vapidKey) });
      await post('/api/push/subscribe', { subscription: sub.toJSON(), lang });
      await post('/api/push/test');
      toast(t('alertsOn'));
    }
  } catch (err) { toast(errText(err), true); }
  syncBell();
});

// ─── Boot ─────────────────────────────────────────────────────────────────────
(async () => {
  try { meta = { ...meta, ...(await call('/api/meta')) }; } catch { /* offline: map still renders */ }
  applyViewMode();
  buildKeys();
  setView(view);
  syncSound();
  applyLang();
  await refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').then(syncBell).catch(() => {});
})();
