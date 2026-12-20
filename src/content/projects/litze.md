---
title: "Litze"
tagline: "Work in parallel. Test what lands together."
summary: >-
  Two coding agents change different files. Each edit passes its checks, but
  together they break a deadline. Try both edits in this version control
  experiment and see what went wrong.
category: tools
status: experimental
visibility: public
repo: "niklas-heer/litze"
homepage: "https://litze.nheer.io/"
docs: "https://github.com/niklas-heer/litze/blob/main/docs/scorecard.md"
started: 2026-12-20
stack: ["Rust", "JavaScript"]
cover: "./litze/cover.png"
coverAlt: "The Litze demo shows three attempts of three seconds each. The last three seconds extend beyond the six-second limit."
highlights:
  - "Give each agent a private view of the same files"
  - "Inspect both versions when edits conflict"
  - "Run a check on the exact edits you want to accept"
---

A client has six seconds to reach a server. It makes two attempts and waits up to two seconds each time.

One agent adds a third attempt. Another gives each attempt an extra second. Either change fits the deadline. They edit different files, so the merge goes through. Now the client can spend nine seconds waiting.

[Try both edits in your browser](https://litze.nheer.io/#demo). Switch either one off and the client meets its deadline again.

I built Litze to try combinations like this without disturbing anyone’s work. Each contributor starts with the same snapshot and keeps their own edits. You can combine two sets of edits, check the result and throw it away. Both contributors keep their versions.

The Rust prototype runs in memory. Run `cargo run -- demo` in the [checkout](https://github.com/niklas-heer/litze) to see what happens when a third agent deletes the file that sets the timeout.

With two edits, it’s easy to try every combination. With ten, there are 1,024 possibilities. I want Litze to find the smallest set that breaks the deadline and tell me what it hasn’t tested yet.
