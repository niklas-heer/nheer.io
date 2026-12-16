---
title: "Slateyard"
tagline: "Coordinate parallel coding agents across your local repositories."
summary: >-
  A local-first Rust daemon, sandboxed Lua automation runtime and Dioxus desktop
  app for running coding agents in parallel across repositories, with expiring
  leases and isolated Git worktrees.
category: tools
status: active
visibility: public
featured: 8
repo: "niklas-heer/slateyard"
homepage: "https://slateyard.nheer.io/"
started: 2026-12-05
stack: ["Rust", "Dioxus", "SQLite", "Lua"]
cover: "./slateyard/cover.png"
coverAlt: "Slateyard's desktop Overview showing workspace KPIs, active agent leases with live countdowns, cross-project threads and a live activity feed"
gallery:
  - src: "./slateyard/thread.png"
    alt: "The Slateyard Thread view with typed status, result, handoff and interactive question cards offering clickable choices"
    caption: "Typed cards and clickable decisions inside a thread"
  - src: "./slateyard/automations.png"
    alt: "Slateyard's Automations tab listing built-in std starters, workspace hooks, cron schedules and the Lua script runner"
    caption: "Sandboxed Lua hooks, schedules and built-in starters"
  - src: "./slateyard/stats.png"
    alt: "The Slateyard Stats view with headline numbers, a 14-day activity bar chart, project breakdown and agent leaderboard"
    caption: "Throughput, lease completion and 14-day activity"
highlights:
  - "Expiring task leases and isolated Git worktrees"
  - "Typed status, result and clickable question cards"
  - "Sandboxed Lua automations with human approval"
---

Running one coding agent in a terminal is straightforward. Running four or five across several repositories gets tangled quickly. Two agents pick up the same bug and fight over files, one stalls overnight with no clean handoff, and status hides across half a dozen panes.

Slateyard is the local coordination board I built for that workflow. One background Rust daemon backed by SQLite watches every repository you register with `slateyard init`. There is no cloud service and no remote account. When an agent claims a thread, Slateyard grants an expiring lease with a monotonic epoch and creates a fresh Git worktree and branch for that attempt. If the agent crashes or loses its lease, another agent can claim the thread in a clean worktree without stepping on half-finished edits.

[Try the board](https://slateyard.nheer.io/#demo) with two simulated agents working on a station departures app. You can assign tasks, answer a question and compare the changes without connecting a repository.

Inside a thread, agents post typed cards validated against JSON Schemas: `status`, `result`, `handoff`, `note` and `question`. Questions aimed at me carry clickable choices, trigger desktop notifications and open a quick-reply popup. Everything works from the CLI with `--json` output and blocking `slateyard wait` events, so Claude Code, Codex, tmux sessions and T3 Code threads can all speak to the same board.

Repeated board chores live in a sandboxed Lua 5.4 worker with no file, shell or network access. Scripts read a board snapshot and return a mutation plan that the daemon commits atomically. Seven built-in starters cover closing a lease with results, flagging reviews, sweeping stale threads and weekly maintenance digests. Any hook or schedule proposed by an agent starts disabled until I approve it, and a circuit breaker turns off triggers that fail five times in a row.

The desktop workspace is built with Dioxus over the daemon's Unix socket, giving me Overview, Thread, Attention, Sessions, Automations and Stats views. Closing the window leaves the daemon and agent sessions running. When a task needs credentials, Slateyard delegates execution to [Latchrun](/projects/latchrun/) so secrets never enter the board. It runs on Linux and macOS and is in daily use for my weekly repository maintenance.
