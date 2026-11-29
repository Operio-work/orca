---
title: Install ORCA Free
nav: Install ORCA
description: Install, check, update, back up, or remove the self-hosted ORCA app.
---

## Before you install {#before}

ORCA Free runs on Linux, macOS, or Windows through WSL2. You need Node.js 20 or newer and an account with one of the supported agent tools. The installer does not need administrator access on Linux or macOS.

## Install on Linux or macOS {#install}

Open Terminal and run:

```bash
curl -fsSL https://make.operio.work/install.sh | bash
```

When it finishes, open `http://127.0.0.1:7171` in your browser. To install from a source checkout, use the project's README instructions.

## Install on Windows with WSL2 {#windows}

1. In PowerShell, install Ubuntu with `wsl --install -d Ubuntu`.
2. Open Ubuntu from the Start menu.
3. In its terminal, run the Linux install command above.

ORCA runs inside Ubuntu. If the installer says systemd is off, you can start ORCA by running `operio-orca start` after Windows restarts. The installer prints the steps to enable systemd if you want ORCA to start with Ubuntu.

## Check and update {#check-update}

In a terminal, run `operio-orca doctor` to check the installation and see suggested fixes. Run `operio-orca update` to update ORCA and its bundled runtime together. Use `operio-orca status` to see whether it is running.

## Back up your settings {#backup}

Run `operio-orca backup` to create a protected archive in the current folder. It includes your settings, routines, drafts, journal, and phone alert keys, but not logs. Add a file path after `backup` to choose where to save it. Keep the archive somewhere safe. To restore it, stop the panel and run `operio-orca restore FILE` with the archive's path.

## Uninstall {#uninstall}

Run `operio-orca uninstall` to remove the app and keep its settings. Add `--purge` only if you also want to delete the ORCA settings and saved data. Review the command output before confirming.

> [!technical]
> ORCA listens on your own computer and has no sign-in screen. Do not expose it directly to the internet. For phone access, use a private connection such as Tailscale or an SSH tunnel; see the security section in the [project README](https://github.com/operio-work/orca#use-it-from-your-phone).

ORCA runs on herdr (Apache-2.0).
