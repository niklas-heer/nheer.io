---
title: "Morrow"
tagline: "A tiny sandboxed language you can check before you run."
summary: >-
  A statically typed, deterministic, sandboxed language you can embed in 17
  host languages or run as safe scripts. Proves tool permissions at compile
  time, measures exact fuel, and seals paused runs to bytes.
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
coverAlt: "Morrow 0.9 title slide showing Ok('replied to #4821') in 78 fuel and 561 bytes peak memory, with capability contracts, static methods and generics, and offline MCP interface generation."
video:
  kind: film
  youtube: "S-WNTMtfy60"
  poster: "./morrow/video-poster.jpg"
  posterAlt: "Morrow 0.9 launch film poster: Prove permissions before a single instruction runs."
  duration: 87
  published: 2026-12-10
  caption: "87 seconds: stopping a rogue tool call at compile time, zero-jitter fuel profiling, HMAC-sealed checkpoints, and 27.7 simulated years of soak testing."
  loop: false
gallery: []
posts:
  - "/posts/2026/12/2026-12-10_stopping-rogue-scripts-before-they-run/"
highlights:
  - "Compile-time capability contracts (pure and uses)"
  - "280 KiB zero-dep VM, 0.02 us fresh sandbox startup"
  - "Exact fuel profiler and HMAC-sealed checkpoints"
---

Morrow is a small, statically typed, deterministic scripting and configuration language built for code you do not fully trust: AI agent scripts, user plugins, customer webhook rules, and typed configs.

Scripts cannot touch the filesystem, network, clocks, environment variables, or OS randomness unless your host explicitly exposes a typed `extern fn`. Every function can declare its own capability ceiling with `pure fn` or `uses [...]`. If any transitive call path reaches an unlisted host tool, the compiler rejects the script with `E0342` and the full call chain before a single instruction runs.

The compiler and 32-bit bytecode VM are written in `#![no_std]` Rust with zero third-party crate dependencies. Adding the VM to a stripped binary costs 280 KiB (smaller than `liblua 5.5`), and starting a fresh sandbox takes 0.02 microseconds. Every run enforces hard instruction (fuel) and memory caps, can pause mid-flight into an HMAC-SHA256 sealed checkpoint (`MRSE` v1) to resume on another worker, and replays bit-for-bit offline from a JSON trace.

Version 0.9.0 adds compile-time capability contracts, static `impl` methods and monomorphized generic functions, `morrow profile` with self-contained flame graphs and CI `--diff` budgets, offline `morrow interface from-mcp` generation from MCP tool schemas, and regression replay. The runtime ships with a shared conformance suite across 17 host languages (Rust, C, C++, Zig, Go, Python, Swift, C#, Java, JS/TS, Odin, Crystal, Ruby, Julia, Ada, D, and Nim) and passed 27.7 simulated years of deterministic soak testing with zero failures.

You can install the single binary with Homebrew, Nix, or my `[nheer]` Arch Linux repository, or try the real compiler and VM in your browser at [morrow-lang.org](https://morrow-lang.org).
