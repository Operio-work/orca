# Styles

One stylesheet split by area. The files load in number order and that order is the cascade:
a later file can override an earlier one, so keep new rules in the file of their area and
keep the numbering. Colours, spacing and type come from `/tokens.css` (Operio tokens v3).

| File | What |
|---|---|
| `01-base.css` | base |
| `02-header.css` | header |
| `03-map.css` | map |
| `04-agent.css` | agent |
| `05-views.css` | views |
| `06-overlays.css` | overlays |
| `07-controls.css` | controls |
| `08-chat-library.css` | chat, library |
| `09-reader.css` | reader |
| `10-admin.css` | admin |
| `12-map-extras.css` | map, extras |
| `13-automations-routines.css` | automations, routines |
| `14-menu.css` | menu |
| `15-agent-side.css` | agent side panel (chat, team, history, settings), reader text size, simple view, avatar sizes |
