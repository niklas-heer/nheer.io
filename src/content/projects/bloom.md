---
title: "Bloom"
tagline: "A short bilingual book of practical ethics, told through a story."
summary: >-
  A single-sitting ethical handbook in English and German: a seven-chapter story,
  25 evidence-labeled principles, 9 daily questions and 134 verified sources,
  built as Typst PDFs, a web reader and an audio drama.
category: web
status: active
visibility: private
started: 2026-01-03
stack: ["Typst", "React", "TanStack Router", "Python", "ffmpeg"]
cover: "./bloom/cover.jpg"
coverAlt: "A botanical ink-and-watercolor illustration of a grafted apple branch bursting into soft pink and white spring blossoms on warm cream paper"
gallery:
  - src: "./bloom/autumn-knife.jpg"
    alt: "An ink-and-watercolor illustration of two autumn apples beside a wooden-handled folding grafting knife and a smooth sharpening stone"
    caption: "Botanical illustrations accompany the story chapters"
  - src: "./bloom/spring-bridge.jpg"
    alt: "An ink-and-watercolor illustration of a stone arch bridge over a stream beside a blossoming apple tree with hills in the distance"
    caption: "From the closing chapter of Before the Frost"
highlights:
  - "Story, 25 principles and 9 daily questions in one sitting"
  - "Every claim labeled by evidence across 134 sources"
  - "Typst PDFs, interactive web reader and audio drama"
---

Most books about how to live well fall into one of two traps. Some hand down timeless rules without checking whether they hold up in practice. Others bury simple habits under academic jargon and pop-science slogans. Bloom is my attempt at a short book that fits in one sitting, stays in plain everyday language, and stays honest about what research can and cannot prove.

It opens with *Before the Frost* (*Vor dem Frost*), a seven-chapter story of about 4,200 words about a fourteen-day race across a mountain before frost kills a village's winter rye. After the story come 25 short principles across five areas (the self, the other, conflict, community and life) and 9 daily questions ordered from morning to evening. Both the English and German editions are written for clear B1 readability with paragraph-for-paragraph parity, transcreated into natural German rather than translated word by word.

Because science can study habits like sleep or perspective-taking but cannot prove a moral commitment, every principle carries one of four evidence labels: well tested, some support, mixed or context-dependent, or ethical value. Behind them sits an evidence ledger and a bibliography of 134 sources spanning classical wisdom traditions and modern psychology and health research, with all 97 DOIs checked against Crossref and classical passages checked against public texts.

The project builds into three formats from the same Typst sources. Typst compiles matching A5 PDFs in English and German using Libertinus Serif. A static web reading room built with React and TanStack Router adds hoverable citation chips, expandable evidence panels, story-to-principle margin links and an interactive diagram. A Python and ffmpeg audio pipeline parses dialogue spans into a six-voice stereo audio drama with ambient soundscapes, mastering chaptered M4B audiobooks, MP3 files and word-level timing data for read-along playback.

Bloom is a private work in progress while I keep refining the text, audio pacing and illustrations.
