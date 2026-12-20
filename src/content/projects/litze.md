---
title: "Litze"
tagline: "Never think about version control again."
summary: >-
  Try your edits with a coding agent’s fix while you both keep working.
  In the demo, two changes pass their tests alone. Together they make a
  warehouse ship one order twice.
category: tools
status: experimental
visibility: public
repo: "niklas-heer/litze"
homepage: "https://litze.nheer.io/"
docs: "https://github.com/niklas-heer/litze/blob/main/docs/scorecard.md"
started: 2026-12-20
stack: ["Rust", "JavaScript"]
cover: "./litze/cover.png"
coverAlt: "Red, yellow and blue strands weave together beside the Litze headline and a link to the warehouse demo."
highlights:
  - "Give each agent a private view of the same files"
  - "Inspect both versions when edits conflict"
  - "Run a check on the exact edits you want to accept"
---

You order one book. The warehouse packs it, but the reply never reaches the shop. What happens when the shop tries again?

One agent added that retry. Another gave each request a fresh ID to make it easier to follow in the logs. Both changes pass the shop’s test on their own. Put them together and the warehouse packs a second box. It uses that same ID to recognize orders it has already packed.

[Try the fix in your browser](https://litze.nheer.io/#demo). Keep the retry and give the logs their own ID. The warehouse now sees the same shipment twice and packs one box.

I want to be able to try a fix from a coding agent without putting my own work aside. In Litze we each start with the same files and keep our edits separate. I can check the first fix, try a second one and go back to the first while the agent keeps working.

The name comes from the German word *Litze*, a flexible wire made of fine strands. Each change is one strand. You choose which ones to test together.

The prototype runs in memory. Run `cargo run --example warehouse` in the [Rust checkout](https://github.com/niklas-heer/litze) to compare all four results.
