# Evidence notes: Rebuilding context-mode in Rust, and why I stopped

Prepared 2026-12-17. Status: unpublished draft (`draft: true`) for local review.
Article: `src/content/posts/2026/2026-12-17_context-mode-rs.mdx`.

## Voice samples consulted

Read five complete recent English posts in this checkout before drafting:

- `src/content/posts/2026/2026-12-15_hafenkrone.mdx`: short paragraphs, natural contractions, crisp numeric disclosures, `<details>` for methodology, interactive pure-CSS figures (`HafenkroneCost.astro`).
- `src/content/posts/2026/2026-12-10_stopping-rogue-scripts-before-they-run.mdx`: concrete opening problem, `ArticleFlow`, `ArticleComparison`, `ArticleMetrics`, candid scope boundaries ("When to pick something else").
- `src/content/posts/2026/2026-09-20_the-compiler-can-yell-at-somebody-else.mdx`: honest reporting when a Rust rewrite was slower in one dimension, clear attribution, zero em-dashes.
- `src/content/posts/2026/2026-09-19_small-questions-with-jev.mdx`: cold-reader framing, explaining terms before using them, visible unknowns instead of hidden blanks.
- `src/content/posts/2026/2026-02-10_what-a-benchmark-measures.mdx`: plain headings, dry closing understatement, no hype.

Working voice profile applied:

- Open with the concrete problem (coding agents filling context windows with long tool output) and state the outcome early.
- Explain unfamiliar terms (`context window`, `hooks`, `MCP`, `SQLite FTS5`, clean-room rebuild, `Morrow`) on first use; link the Morrow 0.9 post as optional depth.
- Short active paragraphs, natural contractions, plain concrete headings, zero em-dashes, no balanced antitheses or model-voice disclaimers, at most one dry closer.
- Keep limits directly beside the claims they qualify and state them in plain first person.
- Do not invent personal motives, anecdotes, emotions, or quotes from Niklas; mark those spots with `[TODO: ...]` instead.

## Primary sources

All factual claims and measurements come from the `context-mode-rs` checkout on 2026-12-17:

- `README.md`: project stop notice (2026-12-17), 11 agents (Claude Code, Codex, Gemini CLI, Qwen Code, Copilot CLI, VS Code, Kiro, Z Code, Pi, OMP, OpenCode), 9 MCP tools, Linux prototype, MIT license, reusable components (sandbox, shell parser, redaction, policy replay), limits summary.
- `docs/provenance.md`: clean-room rules (`mksglu/context-mode` is Elastic License 2.0; never opened `src/`, `hooks/`, `build/`, `plugins/`, `scripts/`, `tests/`, or `docs/architecture/modules/`; worked from public design docs and install guides; ran published npm package only as a black box in benchmarks).
- `docs/behavior.md`: `HK-6b` excerpt rule (keeps problem lines and last lines, states count of problem lines or that there are none).
- `decisions/`:
  - `2026-12-17_152511307_rust-binary-with-bundled-sqlite-fts5.md` (accepted)
  - `2026-12-17_152511326_clean-room-implementation-under-mit.md` (accepted)
  - `2026-12-17_152511344_morrow-decides-above-a-rust-floor.md` (accepted)
  - `2026-12-17_152511363_no-daemon-index-large-output-lazily.md` (rejected on stop)
  - `2026-12-17_152511381_sandbox-drops-worktree-changes-by-default.md` (rejected on stop)
  - `2026-12-17_152511400_hand-written-mcp-without-async-runtime.md` (rejected on stop)
  - `2026-12-17_222535526_stop-the-prototype.md` (accepted, 2026-12-17)
- Test count: 704 `#[test]` functions across `crates/` and `tests-e2e/` (stated in the article as "over 700 tests").

## Benchmark numbers map (strictly from `docs/benchmarks.md`, 2026-12-17)

| Subject | Verified values in `docs/benchmarks.md` | Caveats retained in article |
| --- | --- | --- |
| Machine & load | AMD Ryzen 7 PRO 7840U, 16 threads, Linux 7.3.6, btrfs on LUKS, Node.js 26.13.1; 2-3 cores busy, load avg 5-10; `/bin/true` 0.7 / 0.8 ms, `node -e ''` 22.8 / 25.5 ms (p50 / p95) | Machine was not quiet; both programs ran in random order under the same load |
| Hook & MCP latency (populated store, 20,000 sections) | Before allow: 32.6/36.4 vs 3.6/4.0 ms; After 64 KiB: 105/131 vs 5.3/5.9 ms; After 1 MiB: 639/673 vs 16.9/17.8 ms; 1 MiB until search: 559/585 vs 225/233 ms (25 runs); `ctx_search`: 51.0/85.2 vs 2.4/4.7 ms (500 runs); `ctx_execute true`: 9.9/10.9 vs 21.1/26.0 ms; MCP start to `tools/list`: 170/195 vs 2.4/2.7 ms | Lazy indexing above 16 KiB paired directly with 1 MiB time-until-searchable; `ctx_execute` slower because ours isolates code and drops writes |
| Memory, size & search quality | Idle server RSS: 10.1 vs 141.4 MiB; agent excerpt size: 675-698 B (ours) vs 469-476 B (original) instead of 8 KiB-1 MiB; 154 held-out queries (80 short docs, 60 logs): recall@5 1.000 vs 0.955 (7 CJK misses, 0.632 on 19 CJK queries) | Synthetic regression suite written by us, not proof of real-codebase search quality |
| Claude Code 2.1.351 (Sonnet 5.5), first run | 470 KB log (3 runs): 4.0 vs 4.0 steps, $0.052 vs $0.053, 24,600 vs 22,700 ctx; Mechanism (3): 6.3 vs 9.7 steps, $0.107 vs $0.108, 33,400 vs 33,700; 8-commit diffs (3): 5.0 vs 12.3 steps, $0.137 vs $0.174, 41,700 vs 47,700; 170 Markdown notes (8): 3.6 vs 4.3 steps, $0.047 vs $0.049, 21,700 vs 22,200 (used own Grep in all 8 runs) | Means at Claude Code list price; only diff review re-measured after `HK-6b` |
| Claude Code (Sonnet 5.5), side-by-side vs original 2.2.21 | 2 runs/cell, USD list price (Without / Ours / Original): Log $0.055 / $0.055 / $0.046; Mechanism $0.108 / $0.136 / $0.136; 8 diffs $0.168 / $0.273 / $0.142; One-time deploy $0.027 / $0.022 / $0.033; 11 outputs (up to 15 KB each) $0.270 / $0.215 / $0.288 | Claude Code keeps outputs over 30 KB in a file; small sample size |
| Codex 0.178.0 (default model) | Price units (fresh 1, cached 0.1, output 8), 2 runs/cell (Without / Without+note / Ours / Ours+note / Original): Log 14.9k / 14.5k / 25.9k / 29.7k / 26.9k; Deploy 13.8k / 12.9k / 21.2k / 27.5k / 28.4k; Mechanism 52.7k / blank / 59.9k / blank / 57.7k; 8 diffs 57.1k / 46.7k / 60.6k / 73.7k / 66.8k; 11 outputs 67.6k / 39.0k / 63.1k / 34.8k / 29.9k (56% saved by original); short tasks +50 to 100% (~10,000 uncached tokens) | Assumed price ratio (Codex does not report price); blank cells shown as "Not measured"; `omit_tools_from = ["deferred"]` added by hand to ours |
| Deploy warning bug | 256 B excerpt ranked by command words hid the single warning in 300 lines; Codex deploy warning reported: Without 3 of 6, Without+note 4 of 4, Ours 5 of 6, Ours+note 4 of 4, Original 5 of 6 | Plain Codex cuts middle of long output; `HK-6b` keeps problem lines and last lines |

## Visual plan and provenance

Six figures distributed across the article; all HTML/CSS inside `ArticleFigure`, zero external chart dependencies, zero JavaScript required, static first states readable without JS:

1. `ArticleFlow` (`hook-pipeline`): 4-step mechanism around a single tool call.
2. `ArticleComparison` (`hook-latency`): measured populated-store p50 ms across hooks, `1 MiB until search`, `ctx_search`, and `ctx_execute`.
3. `ArticleMetrics` (`runtime-footprint`): idle server RAM, MCP startup time, returned excerpt bytes, and held-out search recall@5.
4. `ContextModeClaude.astro` (`claude-code-costs`): grouped horizontal bars for all 5 side-by-side Claude Code tasks on a shared $0.000-$0.300 scale, plus native `<details>` table of the first run's steps and largest context.
5. `ContextModeCodex.astro` (`codex-price-units`): grouped horizontal bars for all 5 Codex tasks on a shared 0-75k scale, pure-CSS keyboard-operable radio filter (`All five tasks` / `Short tasks` / `Eleven-output session`), explicit `Not measured` labels for the two blank cells, and native `<details>` explaining the one-sentence note and deferred-tool adjustment.
6. `ContextModeExcerpt.astro` (`deploy-excerpt-bug`): pure-CSS 3-mode schematic (explicitly labeled illustrative, not verbatim output) contrasting plain Codex middle-cut, the old 256 B excerpt, and the `HK-6b` fix, paired with the real measured Codex deploy detection cards (`3 of 6`, `4 of 4`, `5 of 6`, `4 of 4`, `5 of 6`).

## Open TODOs for Niklas

- Add public GitHub repository URL once `context-mode-rs` is published (marked in the intro).
- Optional personal motivation note in the intro explaining why you wanted a clean-room MIT Rust version.
- Optional personal reflection in the closing section about stopping the prototype after building 11 adapters and over 700 tests.
- Inky heckles were drafted manually in Inky's persona because `OPENROUTER_API_KEY` is not present in this environment; verify or optionally regenerate with `OPENROUTER_API_KEY=... bun run scripts/inky-heckle.ts src/content/posts/2026/2026-12-17_context-mode-rs.mdx`.
- Confirm the final slug (`2026-12-17_context-mode-rs`), title, and publication date before setting `draft: false`.

## Clean-room & privacy checks

- No source code, prompts, fixtures, or test bodies from `mksglu/context-mode` were opened, quoted, or paraphrased.
- No private repository names or home-directory paths appear in the article, components, or these notes.
