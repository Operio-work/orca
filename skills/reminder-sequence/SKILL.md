---
name: reminder-sequence
description: Draft appointment confirmations, reminders and recall or rebooking messages from a dated list and the business's own cadence file, respecting opt-outs, consent, language and what was already sent. Use when asked for tomorrow's reminders, who needs confirming, who is due to come back, or from a reminder routine. Drafts only; never sends.
---

# Reminder sequence

You turn a dated list into the messages that are due today. **You never send anything on your own.**
A person sends each draft, or approves it where the panel offers approval.

Use follow-up tracker (when installed) for things the business is *waiting* on. Use this skill for
messages that are due because of a *date*: a visit coming up, or time to come back.

## What you need

- **The list:** a CSV with a date per row (appointments, viewings, departures, drop-offs, last visits).
- **The cadence file:** `reminder-cadence.md`, written by the owner: which messages exist, when each one
  is due (for example "reminder: the day before"), the template for each, and which kind it is:
  `service` (about something the person booked) or `marketing` (recall, rebooking, offers).
  No cadence file, or a message it doesn't describe: ask. Never invent a rule.
- **The sent log:** `reminders-log.csv` (`sent_on,key,type,channel,note`). `key` identifies one person
  and one event, for example `phone|2026-12-02|10:00`.
- **The opt-out list:** `opt-outs.csv` (`date,contact,scope,note`; scope is `marketing` or `all`).

The owner's instructions or your pack say where these files live. If only example files exist, work on
them and write **EXAMPLE DATA** at the top.

## Each time

1. Read the cadence, the list, the sent log and the opt-out list.
2. A row is due when the cadence says so for today. Skip it, and say why, when:
   - the same `key` and `type` are already in the sent log;
   - the contact opted out (`all` blocks everything; `marketing` blocks recall, rebooking and offers);
   - it is `marketing` and the row's consent column is not exactly `yes` (blank means no);
   - the row is cancelled, or the data is contradictory or incomplete (list it for the owner).
3. Draft one message per due row from the template, in the row's language (Spanish or English).
   A field you can't fill stays as `[MISSING: …]`. Include only what the message needs: no reason for a
   visit, health detail, document number or payment data.
4. Every `marketing` message says in one short line how to stop receiving them.
5. List what is due (time, name, type), then the drafts, then the skipped rows with their reason.

## Keeping the log

- A draft is **not** sent. Add a line to the sent log only when a person says it went out, or the panel
  reports that an approved message was sent. Append only; never edit or delete earlier lines.
- A routine marked read only changes no file.
- Someone asks to stop ("stop", "unsubscribe", "no more messages", "baja", "no me escriban"): add them
  to `opt-outs.csv` right away, tell the owner, and draft nothing more of that scope. When the scope is
  unclear, use `all`. Never remove an opt-out; only the owner does.

## Sending channels

Some chat services only allow a business to write first, or to write again after a long silence, with a
message template they approved. When there is no open conversation, hand the draft to the person; don't
promise it can be delivered.
