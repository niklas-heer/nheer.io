---
title: "Lithra"
tagline: "Build a Linux machine that can rebuild itself."
summary: >-
  Describe a development shell and a bootable Linux system with one Morrow
  recipe. Pack a machine into a single executable and change it from the inside.
category: tools
status: experimental
visibility: public
repo: "niklas-heer/lithra"
homepage: "https://lithra.nheer.io/"
started: 2026-09-24
docs: "https://github.com/niklas-heer/lithra/blob/main/docs/systems.md"
stack: ["Rust", "Morrow", "Linux", "QEMU"]
cover: "./lithra/cover.webp"
coverAlt: "Ember builds Nova in QEMU. Nova recreates Ember and the two copies of Ember match byte for byte."
highlights:
  - "One lockfile for the shell and the guest"
  - "Boot a Linux system from a single executable"
  - "Rebuild offline and compare every byte"
---

[Step through the rebuild](https://lithra.nheer.io/#demo) and compare the bytes of two miniature Ember images from Lithra’s tests. The browser uses those samples so you can follow the build without running QEMU.

Run `lithra pack -o ember` on x86-64 Linux. The file you get contains a Linux system, a C compiler and the tools to build another machine.

The interesting part is what happens when you run `./ember demo -o nova`. Ember boots in QEMU, rebuilds its compiler and runtime library, then assembles a second machine called Nova. Nova boots in a fresh virtual machine and uses Ember's recipe to reconstruct the file you started with. Lithra compares the two copies of Ember byte for byte before it saves Nova. Each guest gets 384 MiB of memory, no disk and no network.

For everyday development, the Studio example uses one [Morrow](/projects/morrow/) recipe and one lockfile for a local shell and a bootable guest. You can try the same tools locally, then boot the service and check its response before switching over. Lithra is still experimental.
