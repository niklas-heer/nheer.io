---
title: "zdeck"
tagline: "A fast inline IDE interface wrapped around your real Zsh session."
summary: >-
  A compiled Rust wrapper that runs your real Zsh in a persistent PTY and draws
  live completions, Up-key history recall, a fuzzy file picker and live Omarchy
  themes right under your prompt.
category: tools
status: active
visibility: public
repo: "niklas-heer/zdeck"
started: 2026-12-06
stack: ["Rust", "Ratatui", "Zsh", "PTY"]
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
  - "Keeps your real .zshrc, aliases and full-screen apps"
  - "6.5 ms cold boot to prompt in a 2.8 MiB binary"
  - "Live Omarchy theme sync and 17 built-in presets"
---

Most shell upgrades ask you to leave Zsh behind and rewrite your dotfiles. Plain Zsh plugins stay inside Zsh, but end up fighting its line editor over cursor rows and slow down startup.

zdeck takes a different route. It runs your real Zsh inside a persistent pseudo-terminal (PTY) and draws a compact interactive editor at the bottom of the screen. Your `.zshrc`, aliases, functions, hooks and job control stay untouched. While you compose a command, zdeck owns the prompt. Press Enter and it steps aside, handing the raw terminal straight to Zsh so `vim`, `btop`, `less` and `ssh` behave normally.

While you type, command names highlight live against your real Zsh aliases, functions, builtins and `$PATH`, turning red as soon as a typo stops matching. Grouped completions pull from Carapace, Zsh `compadd`, Zoxide, the filesystem and safe binary-inspected Cobra `__complete` probing, paired with a side-by-side info panel for flags and examples. Pressing Up opens a History Recall drawer right under the prompt with exit codes, durations and working directories, while Ctrl-T opens a streaming fuzzy file picker powered by `nucleo-matcher` and Ctrl-R searches history across sessions with Atuin.

On an Omarchy Linux desktop, zdeck defaults to reading the current Omarchy `colors.toml` and reloads live whenever you switch system themes. Everywhere else it follows your terminal colors or 17 built-in dark and light presets, switchable live with F2 or configured through `zdeck settings`. Fish-style abbreviations expand on Space and never on Enter, so Enter always runs the exact command you see.

The whole core state machine is pure sans-I/O Rust paired with a custom Ratatui backend, tested by a deterministic simulation harness across thousands of seeded fault schedules and an end-to-end suite driving real Zsh inside an outer PTY. On Linux `x86_64`, the stripped binary is 2.8 MiB and boots to a prompt in about 6.5 ms. It installs from my `[nheer]` Arch repository, a Nix flake, or prebuilt releases for Linux and macOS.
