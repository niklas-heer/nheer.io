---
title: "Besuch"
tagline: "Run a script from GitHub and choose what it may do"
summary: >-
  Before a script starts, you see which files and programs it wants and how
  dangerous that is. Switch off any part you don’t like, or build one small app
  from it.
category: tools
status: active
visibility: public
repo: "morrow-lang/besuch"
homepage: "https://besuch.nheer.io/"
docs: "https://github.com/morrow-lang/besuch#readme"
install: "brew install niklas-heer/tap/besuch"
started: 2026-12-30
stack: ["Rust", "Morrow"]
cover: "./besuch/cover.png"
coverAlt: "A sheet of paper with a suitcase waves at an open door. Below, Besuch asks before running report.mr, with git switched off and the danger rated low."
highlights:
  - "See files, variables and programs before a script runs"
  - "Switch parts off and watch the danger rating change"
  - "Build one app of about 0.8 MB with fixed permissions"
---

Many tools ask you to run a script straight from the internet. You can read the script first, but few people do. Even then it’s hard to tell what it will touch.

*Besuch* is German for a visit. The script is your guest, and you decide which doors stay open. Before it starts, Besuch lists every file, variable and program it can reach, with the line of code that uses it. The author can explain each one, but the danger rating looks only at the access.

[Try it in your browser](https://besuch.nheer.io/#demo). The sample script counts lines and would like to run `git` to show who changed a file last. Without `git`, the danger is low and the report works. Turn it on and the danger jumps to high, because a program started by a script can do anything you can do.

The scripts are written in [Morrow](/projects/morrow/), my small language for apps and plugins. Its compiler knows what a script can reach, so Besuch can check the list before anything runs. Authors mark parts as optional when the script also works without them.

If you want to keep a script, `besuch build` turns it into a single file that runs without anything else installed. Nobody can give that app more access later.

Scripts can’t use the network yet.
