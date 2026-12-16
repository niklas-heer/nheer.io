---
title: "Keywink for Omarchy"
tagline: "Key-sequence command launcher for the Omarchy Hyprland desktop."
summary: >-
  An Omarchy shell plugin written in QML and JavaScript that brings Keywink's
  single-key sequences, nested groups and centered Key Guide to Hyprland, using
  the same JSON config format as macOS.
category: apps
status: active
visibility: public
repo: "niklas-heer/omarchy-keywink"
started: 2026-12-05
homepage: "https://keywink.nheer.io/"
stack: ["QML", "JavaScript", "Quickshell", "Hyprland"]
install: "omarchy plugin add https://github.com/niklas-heer/omarchy-keywink --enable"
cover: "./omarchy-keywink/cover.png"
coverAlt: "Two panels of Keywink for Omarchy in dark mode: the root Key Guide listing Go to app, Capture, System and Windows on the left, and the Capture group listing screenshot and recording actions on the right"
highlights:
  - "Runs natively inside the Omarchy Quickshell bar"
  - "Reads the same JSON config as macOS Keywink"
  - "Live config reload and one-key repeat action"
---

When I added an Omarchy Linux desktop next to my Mac, the first habit my fingers missed was [Keywink](/projects/keywink/). I already knew that Hyper+S then `c` takes a region screenshot and Hyper+G opens my app group, and I did not want to memorize a second set of multi-modifier Hyprland chords.

Keywink for Omarchy brings that same key-sequence launcher to Hyprland as a native plugin for the Omarchy shell (`omarchy-shell`). Press one shortcut to open the centered Key Guide, or bind a Hyprland shortcut directly to a group like Capture or Windows. Each row shows its single key, icon, label and optional shortcut hint, and groups can nest up to 12 levels deep. Backspace walks back up a level, Escape closes the guide, and one repeat shortcut reruns your last action without opening the overlay.

[Try both desktops](https://keywink.nheer.io/#demo) with the same set of shortcuts. Press `O` then `T` to open a terminal, or tap the keys in the guide.

It reads `~/.config/keywink/config.json` in the same format as the macOS app, so the structure stays familiar across machines. Actions launch desktop entries through `uwsm-app`, run built-in `omarchy` commands without invoking a shell, open folders or URLs with `xdg-open`, copy text snippets with `wl-copy`, or run explicit shell commands. Saving the file reloads the guide automatically; if a JSON edit breaks, Keywink flags the error on the bar icon and keeps the last working configuration active.

Installing the plugin adds a small command icon to the Omarchy bar. Left-clicking opens a setup card that checks your config and `~/.config/hypr/bindings.lua`, lets you copy starter bindings or edit the config in your default editor, and can hand off Caps Lock Hyper-key setup with `keyd` to your coding agent.

Because it runs inside Quickshell, it follows your Omarchy theme and font live with no separate daemon to manage. It requires Omarchy 4.6 or later and makes no network requests.
