---
title: "Hafenkrone"
tagline: "A peaceful island city builder I made for my dad's iPad."
summary: >-
  Turn a trading post into a harbour town. Lay roads, keep the weavers supplied
  with wool and throw a festival. Play in German or English on an iPad or in a desktop browser.
category: games
status: active
visibility: public
featured: 2
repo: "niklas-heer/hafenkrone"
homepage: "https://hafenkrone.heer.family/"
docs: "https://github.com/niklas-heer/hafenkrone/blob/main/HANDBUCH.md"
started: 2026-12-14
stack: ["TypeScript", "Rust", "WebGPU", "WebGL", "Cloudflare Workers", "D1"]
cover: "./hafenkrone/kapland.webp"
coverAlt: "Cape Land from above, with red roofs, farms, a merchant ship at the quay and the build menu open"
gallery:
  - src: "./hafenkrone/marktplatz.webp"
    alt: "A fisherman on the dock, a fountain with a golden dolphin, two windmills and a bakery in autumn"
    caption: "Autumn by the fountain"
  - src: "./hafenkrone/leuchtfeuer.webp"
    alt: "A sailing ship moored beside the red and white lighthouse at night, with lantern light on the water"
    caption: "The harbour after dark"
  - src: "./hafenkrone/winterhafen.webp"
    alt: "Snow on the roofs and the quay as the sun sets behind the town hall"
    caption: "A winter evening"
  - src: "./hafenkrone/ausstellung.webp"
    alt: "A floating festival hall with a green dome lies off the harbour, with a greenhouse and a clock tower behind it"
    caption: "The floating festival hall"
posts:
  - "/posts/2026/12/2026-12-15_hafenkrone/"
highlights:
  - "Play in German or English on iPad and desktop"
  - "Follow a cart from the farm to the weaver"
  - "Play offline and sync saves with a passkey"
---

My dad used to play Anno. I wanted to give him a little island where he could spend an evening laying out streets and watching the town go about its business. A shortage of wool would be quite enough trouble.

If the warehouse runs out of cloth, you can buy a few rolls from a passing merchant. Or you can follow a cart. Are the sheep farms producing enough wool? How much of the day does the driver spend crossing three tiles of grass? Sometimes a short stretch of road does more good than another workshop.

I wrote the simulation in TypeScript. It advances four times a second at normal speed and saves the state of its random number generator with the island. My own [Rust graphics engine](/posts/2026/12/2026-12-19_hafenkrone-engine/) draws the town with WebGPU, or with WebGL in browsers that don't support WebGPU. I can also run the same island without graphics to see what a new road would change.

The game runs locally. A service worker keeps the game and the harbour master's German voice clips on the device. If you want to carry on at another computer, a Cloudflare Worker and D1 handle optional save sync.
