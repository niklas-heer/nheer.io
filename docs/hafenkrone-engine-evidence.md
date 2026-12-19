# Hafenkrone engine article evidence

Draft: `src/content/posts/2026/2026-12-19_hafenkrone-engine.mdx` (draft, 19 December 2026).
Source repository: `niklas-heer/hafenkrone` at `abf3955` (17 December 2026 02:13 CET).

## Voice samples

- `2026-12-15_hafenkrone.mdx`: the first Hafenkrone post. Short paragraphs, concrete game situations, numbers with their scope, one personal ending.
- `2026-12-17_context-mode-rs.mdx`: technical Rust story. Defines terms on first use, puts caveats next to charts, plain first person.
- `2026-09-04_projector-racing.mdx` and `2026-12-10_stopping-rogue-scripts-before-they-run.mdx`: dry humour used sparingly.

Working profile: open on a concrete moment, explain the project for a newcomer in the first paragraphs, introduce technical terms in plain language, keep limits beside the claims, at most one dry closer, subject headings, no em-dashes.

No Codex writing pass was used for this draft; it was written in the Claude Code session.

## Claims and sources

| Claim | Source |
| --- | --- |
| "Keep Three.js for 1.1" decided 04:41 CET on 16 Dec, half an hour after 1.0 (04:11) | vrdx file-name timestamp `034124154` is UTC; the record was committed in `f3b607c` at 04:50 +0100 |
| 1.0.0 published 04:11 | commit `e70ba34` |
| 1.1.0 done 01:54 on 17 Dec | commit `d0c2d76` (release notes and version). Production served 1.1.0 on 19 Dec (`messages-en` chunk). Exact deploy time not checked. |
| Bake-off: Three.js, wgpu, Bevy; 180 camera poses; 900,168 triangles; Bevy 257 MiB vs wgpu 85 MiB Wasm memory; live game 3.66 vs 3.19 ms; quoted conclusion | commit `e19691f`, `tools/engine-lab/README.md` ("Measurements on 15 December 2026") |
| Second round CPU table (5.62 / 5.25 / 4.29 / 5.78 / 1.70 ms), p95 16.7–16.8 ms in all 14 cases, Rust drew simpler traffic | commit `f4f310b`, same README ("Four renderer experiments after 1.0"). Run at `a6da535`, Chrome 159, Apple M4, other workloads active. |
| Revisit conditions (comparable traffic/effects, physical iPad) | keep-Three.js decision, "Costs and checks" |
| Timeline 04:52–12:30, 12:30 preview, 15:22 CET proposal (UTC 14:22 in file name, committed `3a5ccbb` 15:30), 17:29 no Three.js, 1.1.0 live 02:23 CET 17 Dec | commits `cef7e89`, `5972b03`, `ac4c7dc`, `580c41d`, `6e1a77a`, `c12a475`; proposal `decisions/2026-12-16_142232298_...`; commit `aae984f` |
| 98 commits from bake-off to 1.1.0 notes | `git rev-list --count e19691f^..d0c2d76` |
| Eleven previews rust.1–rust.11 and their contents | `src/i18n/en/releases.ts` |
| Two builds, WebGPU first, fallback triggers, "A graphics failure must never reset the simulation" | proposal decision record |
| Module sizes 423 KB / 2.56 MB | `curl` of `/assets/renderer_webgpu_bg-BfSJSKi8.wasm` (422,639 B) and `/assets/renderer_webgl_bg-DZjlbNZj.wasm` (2,560,286 B) on hafenkrone.heer.family, 19 Dec, no compression requested |
| Reason the WebGL build is larger | Interpretation, hedged in the text ("As far as I can tell"): wgpu's WebGL backend carries shader translation. Not measured. |
| 9,120 / 4,343 lines | `find … -name '*.rs' -o -name '*.ts' -o -name '*.wgsl' \| grep -v test \| xargs cat \| wc -l` over `crates/renderer` and `src/render/native` at `abf3955` |
| HTTP 200 HTML shell during rollout | `DEVELOPMENT.md`, "Run the checks" list |
| Market rush: 10,000 residents in 418 houses | `DEVELOPMENT.md` scenario table (`district`) |
| iPad test procedure | `DEVELOPMENT.md`, "Test the Rust renderer on iPad" |

## Visuals

All screenshots: headless Chromium from Playwright (`nheer.io` devDependency), `--use-angle=swiftshader --enable-unsafe-swiftshader`, 1440 × 900, pixel ratio 1, interface hidden with **Watch the island**, cropped to 1440 × 828 to drop the "Back to the game" button. Capture scripts in the hub's ignored `scratch/hafenkrone-engine/`.

- `harbour.jpg`: `https://hafenkrone-rust.heer.family/?island=harbour&lang=en&engine=webgl`, preview build 1.1.0-rust.11.
- `town-rust.jpg`: same preview, `?island=town`, one mouse-wheel step (200) out.
- `market-rush.jpg`: same preview, `?island=rush`.
- `town-three.jpg`: Hafenkrone 1.0.0 (`e70ba34`) built locally, lab mode, `?scenario=town&panel=0&lang=en`, default camera.

All new-engine shots show the WebGL path in a software renderer. In this Linux machine's Chrome with hardware WebGPU (Vulkan, NVIDIA driver messages), the preview drew buildings, ships and the lighthouse as black silhouettes while terrain and water looked right. Reported to Niklas; not used in the article.

## Agent conversation (added 19 Dec after Niklas confirmed agents should be named)

Source: Niklas's private T3 Code conversation on the `rust-migration` branch (identifiers and full notes in the private hub). Quoted only for Niklas's own messages and short agent quotes. Conversation times are UTC; the post uses CET.

| Claim in post | Thread evidence |
|---|---|
| Started Tuesday evening with "could rust and wasm improve performance?" | first user message, 15 Dec 19:42Z |
| First answer: "I wouldn't rewrite Hafenkrone in Rust right now"; simulation about 2% of CPU time | first assistant answer, 19:43Z (Codex provider items) |
| 84 turns over about 30 hours | thread `runCount` 84; 15 Dec 19:42Z to release 17 Dec 01:23Z |
| GPT model in Codex led until Wednesday evening, handed side jobs to Claude Opus and Gemini Neon | item ids `provider:codex` through run 47; "Opus and Neon are working in parallel" 16 Dec 15:59Z; "ask neon" 17:02Z |
| 19:34 CET "There is a bit of stutter. Can we make the performance five times as fast?", then Gemini 4 Neon | user message 18:34Z; run 48 onwards `provider:antigravity`, thread model `gemini-4-neon` |
| Council of GPT-6.3 Astra and Claude Fable 5.2, four rounds, both approved (9.3/10 and 9/10) | runs 64–76 ("Both Council reviewers approved (Astra 6.3: 9.3/10, Fable 5.2: 9/10)") |
| 15:09 CET "what's left before we can switch over to rust completely?" then "let's do all three in parallel" | user messages 14:09Z and 14:10Z |
| "Deactivate the sound. It's super annoying" during automated browser runs | user message 17:27Z; agent: "The audible WebKit run has ended" |
| iPad impression: "60 FPS, really smooth, with very nice zooming" | user message 16 Dec 21:52Z, on preview rust.9 |
| 1.1.0 live with accounts and saves preserved | final agent message 17 Dec 01:23Z |

Not verified: which exact GPT model led the Codex part, so the post says "a GPT model in Codex".

## MacBook before/after benchmark (19 Dec 2026)

Run by a Claude Opus 5.5 agent on Niklas's MacBook Air through T3 Code. Raw data (per-run CSV, per-scene JSON, screenshots, scripts) stays on that machine.

- Machine: MacBook Air, Apple M4, Chrome 159.0.8154.112 headless via Playwright, AC power. Adapter: ANGLE Metal Apple M4 (WebGL), WebGPU `apple`/`metal-3`, never SwiftShader.
- Method: each commit's own `tools/bench.mjs` loop (scratch wrapper, no tracked edits), 300 frames, 1180×820, three runs per version, alternating 1.0.0 (`e70ba34`), 1.1.0 Rust (`d0c2d76`, lab `?engine=wgpu-streets`, WebGPU) and a 1.1.0 Three.js control.
- 1× cpuMs means (chart averages the five camera modes normal/moving/close/overview/night): town 3.14 → 2.14 (−32%), city 3.45 → 2.82 (−18%), rush follow 4.44 → 3.07 (−31%). Per-mode ratios 1.13–1.68. All arms about 60 fps.
- Control: 1.1 Three.js reference costs about the same as 1.0 (ratio 0.88–1.12), so the renderer accounts for the gain.
- 4× CPU throttle: uneven effect (1.0 rose about 2.2×, Rust town stayed flat), so excluded from the chart. Plain result used: rush 1.0 about 56 fps (55.2–57.2), 1.1 59.4–59.8.
- Production preview build, WebGPU vs WebGL 2, town 1×: 2.21 vs 2.67 ms; all 59.4–60 fps.
- Caveats: lab Rust reads its scene from Three.js objects (shipped build uses a lighter stand-in; production WebGPU town 2.21 ms agrees with lab 2.13). Other apps were running (load 4–9); spread mostly under 0.3 ms. GPU time not measured. Draw calls/triangles not comparable across engines.
- Agent claim quoted in the post: "about 3.3x faster on CPU than production 1.0.0" (thread run 53, 16 Dec 20:08Z).

## Niklas's answers (19 Dec)

- iPad message may be quoted. Tested on his iPad mini: smooth, no lag, no spikes.
- Codex lead model: "probably Astra 6.3" (post says "most likely"). Neon as a sub-agent did much of the performance work; thread shows "ask neon" and a "Neon · isolate WebKit WebGL 2 market rush stalls" helper on 16 Dec.
- Why switch: more performance, a long-term engine optimized for this game, plays well on iPad; going all in because crossing into WebAssembly has a cost. Checked: JS↔Wasm calls and data copying/conversion cost per crossing, so many small calls lose and batched work wins. Thread evidence: wave-height function called once per point was slower in Wasm (15 Dec 19:45Z); the 15:10Z status said the hybrid still used Three.js for models, scene geometry, animation poses and picking.
- His dad has played 1.1, likes it, probably didn't notice a difference.

## Remaining open points

- The measured 72-second iPad run with heat, rotation and backgrounding has not been done; the post says so.
- The leading Codex model is Niklas's best recollection ("most likely GPT-6.3 Astra").
