---
title: "Project Name Generator"
tagline: "Would you still want to type that name every day?"
summary: >-
  A command-line tool that suggests names for software, checks package registries
  and domains, then asks a second model to judge the shortlist.
category: tools
status: experimental
visibility: public
repo: "niklas-heer/project-name-generator"
homepage: "https://names.nheer.io/"
started: 2025-12-30
stack: ["TypeScript", "Bun", "SQLite", "OpenRouter"]
cover: "./project-name-generator/cover.png"
coverAlt: "Dayroll, sift and picstack compared for a photo sorter, with sample scores and registry checks."
highlights:
  - "Choose which registries matter to your project"
  - "Use different models to suggest and judge names"
  - "Keep earlier suggestions in SQLite to avoid repeats"
---

[Try naming a photo sorter](https://names.nheer.io/#demo). The first suggestion, dayroll, plays on a roll of film and the date the photos were taken. Switch the registry profile from Minimal to Rust and watch what happens to the shortlist.

The browser uses fictional scores and availability results. Your description stays in the tab. For a real check, the CLI reads the [profiles](https://github.com/niklas-heer/project-name-generator/blob/main/config/profiles.yaml) that say where each name needs to work. A Rust tool needs a name on crates.io. A Python tool needs one on PyPI.

The CLI can also ask a second model to judge each name. The [judge’s prompt](https://github.com/niklas-heer/project-name-generator/blob/main/prompts/judge-names.md) asks how easy the name is to type, whether it sticks and what story you could tell someone who asks why you chose it.
