# Evidence notes: Stopping rogue scripts before they run

## Primary sources
- Repository: `/home/nheer/Projects/github.com/morrow-lang/morrow` (`v0.9.0`, tag `v0.9.0`, live site `https://morrow-lang.org`).
- Benchmarks: `benchmarks/results.json` (generated `2026-12-10T10:07:32+00:00` on AMD Ryzen 7 PRO 7840U, `taskset -c 2`, performance governor, outputs verified against Python oracle):
  - `cold_vm_new`: Morrow `0.02 us`, Lua 5.5.1 `7.154 us` (358x), LuaJIT 2.1 `26.892 us`, Rhai 1.27.0 `72.338 us` (3,617x).
  - `cold_plugin_call`: Morrow `18.666 us`, Lua 5.5.1 `24.216 us`, LuaJIT 2.1 `37.842 us`.
  - `warm_fib_22`: Morrow `812.843 us` (-36% vs v0.8), Lua 5.5.1 `788.016 us`, LuaJIT 2.1 `92.676 us`, Rhai `20921.774 us`.
  - `footprint_bytes`: `morrow_vm_only_delta` `287,144 B` (`280 KiB`), `liblua_5_5_so` `301,000 B` (`294 KiB`), `libluajit_5_1_so` `620,792 B` (`606 KiB`), `rhai_full_delta` `1,622,576 B` (`1,585 KiB`).
- Soak test: `mise run soak-20y` on v0.9.0 (`27.7 simulated years`, `10,112,513 VM runs`, `2.21B single-step slices`, `0 failures`).
- Launch film: `site/assets/morrow-v0.9-launch.mp4` (`87.0 s`, 1920x1080 30fps, narrated with Niklas's English voice clone, published at `https://youtu.be/S-WNTMtfy60`).

## Voice samples consulted
- `src/content/posts/2026/2026-09-20_the-compiler-can-yell-at-somebody-else.mdx`: Concrete opening friction, verified metrics in `ArticleMetrics` / `ArticleComparison` / `ArticleFlow`, plain first-person limits, zero em-dashes.
- `src/content/posts/2026/2026-08-23_shell-two-pipelines.mdx`: Short active paragraphs, `GitHubRepo` + inline demo video, candid scope boundaries.
- `src/content/projects/tdx.md`: Video frontmatter schema (`kind: film`, `youtube`, `poster`, `duration`, `published`, `caption`).
