---
title: "Kindred"
tagline: "A family tree your whole family shares and adds to."
summary: >-
  A self-hosted web app for a family's history: a tree everyone can browse,
  houses with coats of arms, photographs, places and memories, and an optional AI assistant.
category: web
status: active
visibility: public
featured: 4
repo: "niklas-heer/kindred"
homepage: "https://kindred-demo.niklas-heer.workers.dev"
docs: "https://github.com/niklas-heer/kindred/tree/main/docs"
started: 2026-09-19
stack: ["TypeScript", "React", "TanStack Start", "SQLite", "Cloudflare Workers", "Durable Objects"]
install: "docker run -p 3000:3000 ghcr.io/niklas-heer/kindred:2.8.0"
cover: "./kindred/cover.webp"
coverAlt: "Kindred's Dynasty view of an invented medieval realm: generations of portrait cards, a person panel on the left and a minimap of the whole tree"
video:
  kind: film
  youtube: "UoeDqWzIjes"
  poster: "./kindred/video-poster.jpg"
  posterAlt: "Thumbnail for the Kindred film: 'More than a family tree' beside a daily family quiz card and portrait cards from an invented family tree"
  duration: 55
  published: 2026-11-22
  caption: "A 55-second tour of Kindred: Today, the tree, weekly questions, daily quiz, Atlas and Campaign."
  loop: false
gallery:
  - src: "./kindred/person.webp"
    alt: "A person's page for an invented king: drawn portrait, closest family, a memory, a life timeline and a map"
    caption: "A person's page, with invented sample data"
  - src: "./kindred/arms.webp"
    alt: "The coat of arms designer with a blue shield, a white cross and a gold star, beside charges and tinctures"
    caption: "The arms designer explains each choice"
  - src: "./kindred/atlas.webp"
    alt: "The Atlas: a map of northern Europe with birthplaces of an invented family and a timeline slider"
    caption: "The Atlas replays where the family was born"
highlights:
  - "One SQLite file or Durable Object per family"
  - "Today feed, weekly questions and daily quiz"
  - "Source documents and GEDCOM export for Gramps"
---

In most families one person keeps the records, in a folder or a program nobody else can open. I wanted ours somewhere everyone could reach: find yourself, see how you're related to the great-aunt in the old photograph, and add what you remember.

Kindred is a web app for that. The tree opens on one person and the people around them, as an hourglass of ancestors and descendants, a dynasty following a house down the generations, or a straight line back. Zoom out and the cards turn into name plates, then into small shields, and a minimap always shows the whole family. Search finds anyone and tells you how they are related to you. Each person has a page with a timeline, relatives, stories and a drawn portrait you can adjust.

The parts that make people come back live around the tree. **Today** opens as the family's common room: a feed of family notes, birthdays, a Question of the week that prompts relatives to share a short memory, and a Daily quiz built from your own tree. A branch can become a house with a coat of arms drawn in a designer that explains heraldry as you go, and you can even rule your house in the Campaign, a 12-turn strategy game played across an invented continent. Around that sit the Chronicle, the Cookbook for family recipes, the Gallery for tagged photographs, the Atlas of birthplaces, and a Print view that lays out ancestor charts or a full family book. An optional assistant can answer questions and propose edits if a steward adds an API key, with every change approved by a person.

You can attach a scan or PDF to a source, so the next person checking a date can read the original record. For a move to Gramps, export a ZIP with the media and choose **GEDCOM for other programs** to leave out Kindred-specific tags.

Run Kindred from the published container image, on Node, or on Cloudflare Workers with Durable Objects and R2. Each family gets its own database. Passkeys, roles and per-field visibility control who can see and edit a record.

The first version, from September, was a Rust command-line tool over a Markdown archive. In November I replaced it with this shared web app. The pictures and the live demo use the invented families that ship with the repository.
