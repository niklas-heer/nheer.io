---
title: "Google Tasks Evolved"
tagline: "Google Tasks' full canvas view in a Chrome popup, with a badge across all lists."
summary: >-
  A 2014 Chrome extension forked from Better Google Tasks. Open a simulated
  toolbar popup, switch lists in one click and compare all-lists versus
  default-list badge counts.
category: web
status: archived
visibility: public
repo: "niklas-heer/Google-Tasks-Evolved"
homepage: "https://tasks-evolved.nheer.io/"
started: 2014-04-06
stack: ["JavaScript", "CoffeeScript", "Chrome"]
cover: "./google-tasks-evolved/cover.png"
coverAlt: "A simulated Chrome toolbar with an unfinished task badge and the Google Tasks Evolved canvas popup showing three task lists beside extension options."
highlights:
  - "Toggle the toolbar popup and switch task lists in one click"
  - "Check off or add tasks and watch the toolbar badge update"
  - "Compare all-lists counts against the default list only"
---

In 2014 I forked Better Google Tasks to fix two daily annoyances: I wanted Google Tasks' full canvas view inside the Chrome popup for single-click list switching, and I wanted the toolbar badge to count unfinished tasks across all task lists instead of only the default list.

[Try the simulated extension](https://tasks-evolved.nheer.io/#demo). Click the toolbar icon to open or close the popup, switch between sample lists, check off tasks or add a new one, and watch the badge change. Switch the options panel between **All task lists** and **Default list only** to see the difference that motivated the fork.

Everything stays in tab memory with sample tasks and connects to no Google account. The [Manifest V2 source](https://github.com/niklas-heer/Google-Tasks-Evolved/tree/master/src) preserves the 2014 Grunt and CoffeeScript extension.
