---
title: "PIN Generator"
tagline: "Write down encrypted PINs on paper and decode them in your head."
summary: >-
  A 2016 client-side tool that hides a PIN behind one secret PIN using
  digit-by-digit modulo-10 arithmetic. Try encrypting, decrypting and previewing
  a printable wallet card in the browser.
category: tools
status: maintained
visibility: public
repo: "niklas-heer/pin-generator"
homepage: "https://pin.nheer.io/"
started: 2016-06-11
stack: ["JavaScript", "CoffeeScript", "HTML"]
cover: "./pin-generator/cover.png"
coverAlt: "The PIN Generator workbench showing the 2016 example where 4313 and secret PIN 9796 encrypt digit by digit to 5627."
highlights:
  - "Encrypt or decrypt PINs with step-by-step digit math"
  - "Try the 2016 example or 4- and 6-digit sample presets"
  - "Preview a printable card that never shows the secret PIN"
---

Back in 2016 I wanted a way to keep track of several PINs without writing the real numbers on paper. The idea behind PIN Generator is simple: pick one secret PIN to remember, subtract it from your real PIN one digit at a time modulo 10, and write down only the encrypted result.

[Try the workbench](https://pin.nheer.io/#demo) with the original 2016 example (`4313` and secret `9796` produce `5627`). To recover the real PIN later, add the written digits and your secret PIN column by column and drop any carry (`5 + 9 = 14`, keep `4`).

Everything runs in your browser and never leaves the tab. The site keeps its original `pin.nheer.io` address on Cloudflare, preserves the [original CoffeeScript math](https://github.com/niklas-heer/pin-generator/blob/master/assets/js/pin-helper.coffee), and adds an honest note on why a real password manager is stronger than reusing one secret PIN across many cards.
