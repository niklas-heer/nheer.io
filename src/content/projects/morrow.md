---
title: "Morrow"
tagline: "Let people script your app and decide what their code can do."
summary: >-
  A small, statically typed language you can embed in 17 host languages.
  Restrict the functions a script can call, limit its memory and record a run
  to replay offline.
category: tools
status: active
visibility: public
repo: "morrow-lang/morrow"
homepage: "https://morrow-lang.org"
docs: "https://morrow-lang.org/docs.html"
started: 2026-01-27
stack: ["Rust", "Bytecode VM", "C ABI", "WebAssembly"]
install: "brew install niklas-heer/tap/morrow"
cover: "./morrow/cover.webp"
coverAlt: "Morrow's sunrise over a valley, with the line See what your code will do tomorrow"
video:
  kind: film
  youtube: "xMgkaCNFiqE"
  poster: "./morrow/video-poster.jpg"
  posterAlt: "Morrow 1.0 film showing its three examples, a game, an editor and an AI tool"
  duration: 55
  published: 2026-12-12
  caption: "One language in three apps. Change the rules of a game, extend an editor and control an AI tool."
  loop: false
gallery: []
posts:
  - "/posts/2026/12/2026-12-20_proving-morrow-with-kani/"
  - "/posts/2026/12/2026-12-10_stopping-rogue-scripts-before-they-run/"
highlights:
  - "Compile-time capability contracts (pure and uses)"
  - "Typed configuration with a source for each setting"
  - "Offline replay with field-by-field comparisons"
---

How do you debug a script that sends messages without sending the same message twice? In Morrow you can record the calls the script makes and the answers it gets. Change the code, replay the run offline and see exactly which fields changed.

The host app chooses the functions a script can call. If you say a plugin can read an issue and it tries to post a reply, the compiler points out the chain of calls that led there. The app can also put a limit on memory and the number of instructions each run gets.

I use Morrow for the file switcher in [Zeile](/projects/zeile/), the booking rules in [Yearwood](/projects/yearwood/) and the Linux recipes in [Lithra](/projects/lithra/). For configuration, you can trace a setting back to the file that supplied it and compare the result with and without an override.

The [browser playground](https://morrow-lang.org/#game) runs the compiler and virtual machine locally. Try changing what the creatures do when they crowd together and see how many make it to turn 100.
