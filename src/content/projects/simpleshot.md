---
title: "simpleShot"
tagline: "A screenshot and a link on the clipboard, in one command."
summary: >-
  A Linux screenshot tool I wrote in Go in 2015. Try selecting part of an
  illustrated desktop, choosing a filename and previewing a share link.
category: tools
status: archived
visibility: public
repo: "niklas-heer/simpleShot"
homepage: "https://simpleshot.nheer.io/"
started: 2015-01-23
stack: ["Go", "ImageMagick", "xclip"]
cover: "./simpleshot/cover.png"
coverAlt: "A selection box around a lighthouse on an illustrated desktop, with the cropped image and filename beside it."
highlights:
  - "Draw a selection or move it with the keyboard"
  - "Choose the filename alphabet and length"
  - "Preview a share link without uploading anything"
---

In 2015 I wrote a small Go program to turn a screenshot into a link I could paste into a conversation. On Linux, `simpleShot --select --upload` called ImageMagick to capture a rectangle, uploaded the file over FTP and copied its URL to the clipboard.

[Try it on the lighthouse](https://simpleshot.nheer.io/#demo). Drag the box to the sailboat or use the arrow keys to move it. Hold Shift while pressing an arrow key to resize the selection. Change the filename length, then capture the selection to see what the link would look like.

The browser demo works entirely on the illustration. It never sees your desktop or uploads a file. The [original Go source](https://github.com/niklas-heer/simpleShot/blob/master/simpleShot.go) shows how the command worked.
