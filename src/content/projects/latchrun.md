---
title: "Latchrun"
tagline: "Let agents run approved commands with your secrets."
summary: >-
  A local Rust broker that gives approved commands scoped secrets from
  1Password, pass or a file, so coding agents can test or deploy without seeing
  your vault.
category: tools
status: active
visibility: public
repo: "niklas-heer/latchrun"
started: 2026-09-19
homepage: "https://latchrun.nheer.io/"
stack: ["Rust", "SQLite", "1Password CLI"]
install: "brew install niklas-heer/tap/latchrun"
cover: "./latchrun/cover.webp"
coverAlt: "A terminal starting a Latchrun session, running an approved command whose secret output shows as REDACTED, rejecting a reused operation ID and an unapproved rm command, then listing the operations"
gallery:
  - src: "./latchrun/dashboard.webp"
    alt: "The Latchrun dashboard in dark mode with commands accepted, success rate, median command latency, credential cache hit rate and a chart of command outcomes"
    caption: "The local dashboard, with a few demo sessions"
highlights:
  - "Only exact, approved commands receive secrets"
  - "Operation IDs prevent accidental replays"
  - "Optional OS sandbox for files and network"
---

When a coding agent runs a deploy script, the script needs a token. With a password manager that means a prompt for every command, or a long-lived secret lying around in an environment variable. I didn't want either.

[Try a session with a fictional token](https://latchrun.nheer.io/#demo). Run the approved command, change one argument and check the dashboard to see which request went through. The browser simulates both requests.

Latchrun sits in between. A profile, a small JSON file, names the credentials a piece of work needs and the exact commands allowed to receive them: the absolute executable and every argument, with no prefix matching and no shell guessing. You start a session from that profile, Latchrun resolves the credentials once from 1Password, `pass` or a private file, and caches them in memory for as long as you allow. For overnight runs, `--unattended` resolves every credential up front while you are still at the keyboard and holds the session open for up to 24 hours. Each `latchrun run` then gets a minimal environment with only what the profile declares. Anything that isn't on the list is refused.

The rest is about what happens when things go wrong. Every run carries an operation ID, and an ID can't be used twice, even after a restart, so a reconnecting agent can't repeat a deployment by accident. Exact secret values are redacted from the output. Profiles can switch on an OS sandbox that restricts which files a command may write and whether it may use the network. Coordinators such as [Slateyard](/projects/slateyard/) can also invoke `status_only` runs over the socket inside admitted Git worktrees, keeping command output and secrets completely off the coordination board.

To see what happened, there is the CLI, an adapter for agents that speak MCP, and a local dashboard with sessions, outcomes, latency and how often the cache saved a lookup. The limits are worth saying plainly: a command that receives a credential can still leak it, and Latchrun doesn't confine everything running as your user.

It runs on macOS and Linux, installs via Homebrew or my signed `[nheer]` Arch Linux repository (`pacman -S nheer/latchrun`), and tests Bash, Zsh and Fish as callers. It is early, and the profile format may still change before a stable release.
