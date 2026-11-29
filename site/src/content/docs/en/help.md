---
title: Help and troubleshooting
nav: Help
description: Fix common sign-in, panel, phone alert, and local install problems.
---

## Managed sign-in {#managed-sign-in}

If your email and password do not work, check for typing errors and make sure you are using the account you were invited to. Invitations are single-use and may expire. Ask the person who invited you for a new invitation if needed. If your account is disabled, contact Operio at [talk.operio.work](https://talk.operio.work).

## Missing controls {#missing-controls}

Your panel shows actions allowed by your account role and setup. Client viewers cannot manage model access or knowledge, invite users, or approve drafts. If you are a client admin and expected a control that is missing, ask your Operio contact whether the feature is enabled for your account.

## Phone alerts do not appear {#alerts}

Check that notifications are allowed for the ORCA site in your browser and device settings. On iPhone, add ORCA to your Home Screen before enabling alerts. If alerts still do not work, try the same account in a supported browser.

## ORCA Free will not open {#free-open}

Check that ORCA is running, then open it in a browser on the computer where you installed it. If you restarted your computer, ORCA may need to be started again.

> [!technical]
> Open `http://127.0.0.1:7171` on the computer where ORCA is installed. Run `operio-orca doctor` in a terminal for installation checks and suggested fixes. `operio-orca status` checks whether the service is running; `operio-orca logs` shows recent service logs. WSL2 without systemd may need ORCA started again after Ubuntu restarts.

## Need more help? {#contact}

For help with ORCA Managed, contact Operio at [talk.operio.work](https://talk.operio.work). For ORCA Free, check the [project README](https://github.com/operio-work/orca) and [security notes](https://github.com/operio-work/orca/blob/main/SECURITY.md).
