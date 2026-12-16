---
title: "Takewise"
tagline: "Record voiceover to picture on a Mac, with every take checked locally."
summary: >-
  A native macOS app for recording narration over a finished film: read from a
  timed teleprompter, catch word, timing and sound issues while still at the mic,
  and export one synced narration track.
category: apps
status: active
visibility: public
featured: 6
repo: "niklas-heer/takewise"
homepage: "https://takewise.nheer.io/"
started: 2026-11-23
stack: ["Rust", "GPUI", "whisper.cpp", "ffmpeg"]
install: "brew install --cask niklas-heer/tap/takewise"
cover: "./takewise/cover.png"
coverAlt: "Takewise's recording window during a take over NASA Earth footage, with a REC badge, a running slot bar, scrolling teleprompter words, and film and voice playback sliders"
video:
  kind: film
  youtube: "6kujiHjqDhg"
  poster: "./takewise/video-poster.jpg"
  posterAlt: "Thumbnail for the Takewise film: 'Every take, checked' over the recording window mid-take on the left and a take list showing retake, listen and keep verdicts on the right"
  duration: 59
  published: 2026-11-23
  caption: "A 58-second film showing Takewise checking takes against a finished cut."
  loop: false
gallery:
  - src: "./takewise/takes.png"
    alt: "The take list for one line showing listen for a misheard word, two retakes for running long and a missing word, and take 4 chosen with a filled star"
    caption: "Every take gets a keep, listen or retake verdict with a reason"
  - src: "./takewise/audio-panel.png"
    alt: "The Takewise audio panel with an audio interface selected, per-channel live meters, headphone output selector and a red near-clipping indicator"
    caption: "Per-channel input meters and a clipping light"
  - src: "./takewise/export.png"
    alt: "A 60-second exported narration waveform at -16.0 LUFS with six shaded takes lined up to their slots across the film"
    caption: "One exported file, lined up from the first frame"
highlights:
  - "Teleprompter timed directly to your film"
  - "Local whisper.cpp checks for words and timing"
  - "Exports one synced track ready for your editor"
---

When I started making short films for my projects, recording the voiceover was the clunkiest step. Recording into a plain audio app meant no picture in front of me, the script in another window, and one long file to scrub through later. Recording inside a video editor showed the film, but left retakes and script lines scattered. Either way I only caught a dropped word or a line that ran into the next cut after leaving the mic.

Takewise records narration one line at a time against the finished video. `takewise init` creates a project folder around your cut, and `script.toml` holds each line with its start time in seconds. Open the window with `takewise record` and press Space: the film plays from three seconds before the line, counts in 3-2-1, and fills the words across the slot at an even pace. Closely spaced sentences group into a passage so you can record them in one breath with Shift+Space and still replace a single line later.

Right after each take, Takewise runs local checks on your Mac. It transcribes the recording with whisper.cpp without showing it the script, then flags missing or extra words, speech that runs past the slot, clipping, coughs, or high room noise. Each take comes back as `keep`, `listen` or `retake` with the reason, and pressing P plays it back locked to the film so you decide which one to keep.

A setup check walks you through your gain, records five seconds of room tone for noise reduction, and measures round-trip audio latency with short beeps. When every line has a chosen take, `takewise export` writes one mono WAV or FLAC file at -16 LUFS that matches the exact length of the film, plus a JSON manifest of every take's timings. Drop it at the start of your editor timeline and every line lands on its shot.

Everything outside the recording window runs through the `takewise` CLI with JSON output, so a coding agent can draft the timed script, check take status and export while I stay at the mic. Like Focal, the app is written in Rust on GPUI for Apple Silicon Macs on macOS 14 or later. I used it to record the voiceovers for both Focal's film and Takewise's own film, and it is still early: hardware monitoring stays on your interface, and scripts still live in `script.toml`.
