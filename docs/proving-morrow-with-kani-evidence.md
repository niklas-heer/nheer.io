# Testing Morrow's compiler prover with simulation and Kani — evidence notes

Post: `src/content/posts/2026/2026-12-20_proving-morrow-with-kani.mdx` (published, 20 December 2026).
Source repository: `morrow-lang/morrow` at `452f097` (20 December 2026) and `v1.5.0` tag `9bfb80a` (18 December 2026).

## Voice samples

- `src/content/posts/2026/2026-12-19_hafenkrone-engine.mdx`: concrete opening, numbers with denominators and dates, plain first person, honest caveats beside claims.
- `src/content/posts/2026/2026-12-17_context-mode-rs.mdx`: technical Rust writing, pure-CSS interactive `ContextModeExcerpt.astro` pattern, defines unfamiliar terms inline.
- `src/content/posts/2026/2026-12-10_stopping-rogue-scripts-before-they-run.mdx`: prior Morrow post (0.9.0); linked rather than repeated.
- `src/content/posts/2026/2026-09-20_the-compiler-can-yell-at-somebody-else.mdx`: Rust compiler/tooling story, clear separation of what checks prove vs. what they don't.
- `src/content/posts/2026/2026-09-20_an-octopus-in-the-corner.mdx`: understated voice, short paragraphs.

Working profile: lead with the concrete technical stake, orient a newcomer on Morrow and refined types in the opening paragraphs, keep limits next to the claims they qualify, plain subject headings, natural contractions, zero em-dashes.

No Codex writing pass was used for this draft; it was drafted directly from primary repository artifacts and verified with `check_prose.py`.

## Claims and sources

| Claim | Source |
| --- | --- |
| v1.0.0 soak baseline: 520,000 base seeds across 4 workloads, 10,112,513 distinct VM runs, 27.69 simulated years at 1,000 runs/day (reported as 27.7 years in v0.9 post) | `git show v1.0.0:conformance/soak_report.json` and `src/content/posts/2026/2026-12-10_stopping-rogue-scripts-before-they-run.mdx` |
| Jump from 1.0 to 1.5.0: 349,539,447 / 10,112,513 = 34.565x (rounded to 34.6x); 27.7 years to 957 years (956.99); 520,000 to 5,200,000 base seeds (10x) | `conformance/soak_report.json` at `v1.0.0` vs `v1.5.0` (`605abf7`) |
| Boundary/contract checks emitted at runtime; internal refinements rely on static proof with no runtime check | `morrow-lang/morrow` `crates/morrow-compiler/src/prove.rs` lines 3–8 and `spec/compatibility.md` |
| Static prover ~5,400 lines; Kani harnesses cover ~270 lines; 8 `Prover` pieces + 1 `Variants::join` piece extracted | `decisions/2026-12-19_232422294_keep-kani-proofs-of-prover-arithmetic.md` ("Cost" and "Limits") |
| 5,200,000 base seeds, 349,539,447 distinct VM runs (333,939,205 counted, 15,600,242 estimated), 7,640.21 s (~127 min) on 16 threads, 0 failures, 0 coverage misses, 956.99 simulated years at 1,000 runs/day | `conformance/soak_report.json` (`v1.5.0`, commit `605abf7`) |
| Per-workload VM runs: W5 158,377,176 (14,237,441 programs, 298,766,780 internal checks held); W3 59,177,682 (7,356,858,907 lockstep slices, 6,624,147 restores); W1 57,598,136 (18,399,068 fault injections); W6 30,194,663 (46,487,365 checkpoint mutants, 16,426,094 sealed); W2 28,591,548 (41,600,000 mutated images); W4 15,600,242 estimated (14,036,546,986 bytes) | `conformance/soak_report.json` |
| Wildcard `let _: Pos = -5` bug found by Workload 5 | Commit `47053a7` (`fix(compiler): prove refined annotations on wildcard let bindings`) |
| Early return inside `Type.of` (`P.of(if true { return Some(0) } else { 1 })`); 2 failures in first 2,000 seeds on prior prover | Commit `330a13a` (`fix(compiler): tag only the result of a returned Type.of`) |
| Match guard mutating `r.e` lets later arm assume old `E::A` and return `E::B` as `Good`; 70 failures in 5,000 seeds on unfixed prover | Commit `a51aef6` (`fix(prove): stop narrowing a match field after a guard may change it`) |
| 27 Kani harnesses (Kani 0.68.0): 21 in `crates/morrow-compiler/src/prove/proofs.rs` (18 fast, 3 slow behind `cfg(kani_full)`), 6 in `prove/variants/proofs.rs` | `grep -rn '#[kani::proof]' crates/morrow-compiler/src/prove/` and `decisions/2026-12-19_232422294_keep-kani-proofs-of-prover-arithmetic.md` |
| 6 of 7 planted bugs caught; 7th removed a redundant check | Decision record ("Why") |
| Review caught 4 weak proofs (one-directional `disjoint`, skipped trapping inputs, missing empty-set base case, overstated coverage) | Commit `7fb3372` and `5976543` |
| Local `-j 4` timings: 24 fast proofs in 78 s (~2.5 CPU min, 3.2 GB peak RAM); full 27 in ~8 min (17 CPU min); GitHub `ubuntu-24.04` runner: ~15 s Kani install, 1m 37s fast, 8m 17s full | Decision record ("Cost") |
| Solver walls: interval `*` >9 min even at `±2^7`; dense 64-bit word `indices` ~10 GB RAM (8-bit assume 4 min, 16-bit 11 GB); recursive `Drop` fixed with `core::mem::forget`; `[u64; 4] == [0; 4]` `memcmp` loop hit `unwind(5)`; bare `-j` swapped on 10 GB free; lingering `cbmc` child processes | Decision record ("Limits"), `prove/proofs.rs` module doc, and commit `7fb3372` / `d2e22c8` |
| Setup download sizes: 485 MB bundle + 1.5 GB nightly toolchain (`nightly-2026-08-21`); 1,357 tests in `mise run check`; nightly CI 100,000 seeds; independent sandbox audit pending | Decision record ("Cost") and `README.md` ("How Morrow is tested") |

## Visual provenance

- `soak-150-metrics` (`ArticleMetrics`): measured counts directly from `conformance/soak_report.json` (`605abf7`).
- `soak-workloads-split` (`ArticleComparison`): measured distinct VM runs per workload from `conformance/soak_report.json` (Workload 4 explicitly noted as estimated).
- `kani-prover-coverage` (`src/components/MorrowProverCoverage.astro`): pure-CSS radio-tab explorer (no JS required, keyboard-operable, static default tab visible without JS). All counts, bounds, and timings come from `decisions/2026-12-19_232422294_keep-kani-proofs-of-prover-arithmetic.md` and `crates/morrow-compiler/src/prove/{proofs.rs,variants/proofs.rs}`.
- `verification-layers` (`ArticleFlow`): workflow architecture from `.github/workflows/kani.yml`, `mise.toml`, and `README.md`.

## Remaining open points

- First-person voice uses "I" consistently with other posts on `nheer.io`. If Niklas wants the post to explicitly name the agents that ran the Kani spike and review (as in `2026-12-19_hafenkrone-engine.mdx`), that can be added on his confirmation.
- Published (`draft: false`) on 20 December 2026.
