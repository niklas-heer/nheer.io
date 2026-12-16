---
title: "Yearwood"
tagline: "Replay yesterday's sales with today's bug fix."
summary: >-
  An experimental embedded database that keeps the original requests and their
  results. Branch from an earlier version, change a rule and compare what happens
  when you replay the same requests.
category: tools
status: experimental
visibility: public
repo: "niklas-heer/yearwood"
homepage: "https://yearwood.nheer.io/"
docs: "https://github.com/niklas-heer/yearwood/blob/main/docs/relational.md"
started: 2026-12-14
stack: ["Rust", "redb", "Morrow"]
install: "brew install niklas-heer/tap/yearwood"
cover: "./yearwood/cover.png"
coverAlt: "In the original sale one buyer gets all three tickets. Replaying the same requests with the corrected rule gives three buyers one ticket each."
highlights:
  - "Keep declined requests as well as sales"
  - "Branch from a past version without changing it"
  - "Compare the original and replayed decisions"
---

A concert has three seats left and a limit of two tickets per person. The booking code checks how many tickets you already have. It forgets to count the ones in your basket. A buyer with one ticket orders two more and gets all three.

Fixing the rule is easy. Who else would have got a ticket? If all you kept was a table of successful sales, the other buyers have disappeared.

Yearwood records the requests it declined, too. [Replay the sale in your browser](https://yearwood.nheer.io/#demo) and switch between the two booking rules.

Run `yearwood demo show.yw 915` in an empty directory to try the example. The demo branches from version 1 and replays the next five requests with a corrected [Morrow](/projects/morrow/) rule. Compare versions 6 and 12 with `yearwood inspect`. Three decisions change. You can still read the original sales.

Both storage formats are experimental. Use disposable data only.
