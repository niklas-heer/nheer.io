---
title: "zdeck"
tagline: "Find a project task, run it and jump straight to the failing line."
summary: >-
  Completions, searchable history and project tasks for Bash and Zsh.
  Keep your aliases and startup files, open errors in your editor and compare
  the output of two runs.
category: tools
status: active
visibility: public
repo: "niklas-heer/zdeck"
homepage: "https://zdeck.nheer.io/"
started: 2026-12-06
stack: ["Rust", "Ratatui", "Zsh", "Bash", "PTY"]
install: "pacman -S nheer/zdeck"
cover: "./zdeck/cover.png"
coverAlt: "zdeck's grouped completion menu for git checkout beside a contextual info panel showing flags and descriptions"
video:
  kind: demo
  src: "/assets/projects/zdeck/demo.mp4"
  poster: "./zdeck/video-poster.png"
  posterAlt: "zdeck showing grouped git checkout completions next to the contextual command info panel"
  duration: 21
  published: 2026-12-06
  caption: "Command tags, grouped completions, Up-key history recall, Ctrl-T files and live theme switching."
  loop: true
gallery:
  - src: "./zdeck/recall.png"
    alt: "zdeck's Up-key History Recall drawer pinned beneath the prompt with command exit badges, durations and working directories"
    caption: "Up-key History Recall with exit status, duration and directory"
  - src: "./zdeck/files.png"
    alt: "The Ctrl-T fuzzy file picker showing multi-select marks, file icons and highlighted character matches"
    caption: "Ctrl-T multi-select fuzzy file search"
  - src: "./zdeck/settings.png"
    alt: "The zdeck settings terminal UI with Appearance controls on the left and a live theme preview on the right"
    caption: "Interactive settings UI with live theme preview"
highlights:
  - "Keep your Bash or Zsh startup files"
  - "Discover project tasks with Alt-T"
  - "Compare command output across runs"
---

In an unfamiliar repository, the first question is usually how to run the tests. Press **Alt-T** to see the project's tasks and what each one runs. If a test fails, **Alt-O** lets you pick a source location from its output and open it in your editor. **Alt-R** prepares another run. Search for **Compare** in the F4 menu to see what changed.

zdeck runs Bash or Zsh inside a persistent pseudo-terminal. You keep your startup files, aliases, functions and job control. As you type, zdeck shows completions and explains flags. Press Up to see recent commands with their exit codes, durations and working directories. Ctrl-T opens a file picker.

When you start Vim, less or ssh, zdeck hands over the terminal. On Omarchy it follows the desktop theme as you change it. You can [try the controls in a browser](https://zdeck.nheer.io/#demo).
