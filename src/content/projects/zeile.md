---
title: "Zeile"
tagline: "A native text editor you can take apart while you use it."
summary: >-
  Change which files the switcher shows, build a panel or give it a keyboard
  shortcut. Zeile runs on Linux and macOS. You can edit its tools in Morrow
  and try your changes without rebuilding the editor.
category: apps
status: active
visibility: public
featured: 1
repo: "niklas-heer/zeile"
homepage: "https://zeile.nheer.com/"
docs: "https://zeile.nheer.com/docs/"
started: 2026-12-09
stack: ["Rust", "Morrow", "Linux", "macOS"]
install: "brew install --cask niklas-heer/tap/zeile"
cover: "./zeile/workshop.webp"
coverAlt: "Zeile showing the source of the file switcher beside the Inspector, with the filter for unsaved files highlighted"
video:
  kind: film
  youtube: "-THCfU3mV8U"
  poster: "./zeile/poster.jpg"
  posterAlt: "Why I built Zeile, with the editor icon and a line of code that turns on the unsaved files filter"
  duration: 275
  published: 2026-12-14
  caption: "I change the file switcher, then edit a Markdown file by dragging a point on a chart."
gallery:
  - src: "./zeile/split.webp"
    alt: "A triage desk in Zeile with a list of tickets on the left and a detail view and notes on the right"
    caption: "A plugin can take over the whole workspace."
  - src: "./zeile/models.webp"
    alt: "Agent Studio showing a proposed test command and a model picker with controls for reasoning and comparisons"
    caption: "Pick the models to compare and review the command an agent wants to run."
highlights:
  - "Edit the tools that ship with the editor"
  - "Try plugins in a browser before installing Zeile"
  - "Compare two to four models on the same task"
---

Say you have twenty files open and want to see just the two you haven't saved. In Zeile, type `:plugin-source buffers`. That opens the code behind the file switcher in the editor you're already using.

Change `ONLY_UNSAVED` to `true`, preview the shorter list and install your copy. You can keep the original switcher around. Both are small programs written in [Morrow](/projects/morrow/). You can [try writing a plugin in your browser](https://zeile.nheer.com/#studio).

The same tools let you go further. The triage desk in the gallery gives each ticket a pane for notes. In the film I drag a point on a chart and you can watch the number change in the Markdown source.

If you work with coding agents, `Space A` opens Agent Studio. Give a few models the same task and compare their answers, token counts and estimated costs side by side.
