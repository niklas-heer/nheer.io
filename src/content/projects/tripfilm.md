---
title: "tripfilm"
tagline: "Catalogue a trip's photos and clips so you and an agent can cut a film."
summary: >-
  A Rust CLI that turns folders of travel photos and video clips into one
  append-only catalogue, vision contact sheets, chapter shortlists, ducked
  music beds and frame-accurate DaVinci Resolve edit lists.
category: tools
status: active
visibility: private
started: 2026-11-15
stack: ["Rust", "ffmpeg", "exiftool", "DaVinci Resolve", "HyperFrames"]
cover: "./tripfilm/cover.png"
coverAlt: "tripfilm status output for an invented coastal road trip showing six chapters, a vision shortlist contact sheet, and DaVinci Resolve video, graphics and ducked music bed tracks"
highlights:
  - "Never modifies original photos or video clips"
  - "Links duplicates, clock offsets, blog posts and transcripts"
  - "Writes Resolve edit lists and ducked music beds"
---

Postcard cuts a single day of footage into a 90-second highlight. Editing a whole multi-week trip into a ten-minute film is a different problem: thousands of photos and clips across multiple cameras, phones with slightly drifted clocks, burst duplicates, blog entries written on the road and spoken clips that need transcripts before anyone can pick a cut.

tripfilm starts with a strict boundary: `00-originals/` is read-only. Every derived file lives under `10-catalogue/` and `20-blog/`. The Rust CLI reads camera metadata with `exiftool`, generates thumbnails with `sips` and `ffmpeg`, normalizes clock offsets per device, flags near-duplicates with perceptual hashes, links photos already used in trip blog posts and assigns every item to a chapter by time. Everything lands in one append-only JSONL catalogue (`10-catalogue/items.jsonl`) that later passes extend without overwriting earlier work.

For video clips, tripfilm groups footage by day so Postcard can split shots and transcribe speech, then imports the shots and clip contact sheets back into the catalogue. From there, `tripfilm sheets` builds contact sheets of unrated moments alongside prompt files so an AI agent can describe and rate batches, and `tripfilm shortlist` turns the approved picks into a chapter plan.

The final stage bridges straight into DaVinci Resolve. `tripfilm edl` writes frame-accurate chapter edit lists (`50-resolve/edl/<chapter>.json`) that pair clips with HyperFrames title, map-leg and credits graphics, while `tripfilm bed` mixes a music track ducked cleanly under narration and kept ambient sound.

The cover above uses invented sample data from a fictional coastal loop.
