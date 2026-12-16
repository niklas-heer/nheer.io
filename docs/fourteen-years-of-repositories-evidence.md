# Evidence notes: "Fourteen years on GitHub, and forty-six repositories archived in one night"

Prepared 2026-12-17 from Niklas's spoken brief, live GitHub GraphQL/Search API
queries on `niklas-heer`, and the triage cleanup completed on 2026-12-16/17.
Status: published 2026-12-17 on Niklas's instruction (`draft: false`).
Article: `src/content/posts/2026/2026-12-17_fourteen-years-of-repositories.mdx`.

Private repository names and internal details of private projects (including the
private portfolio dashboard) are deliberately excluded from both the article and
this public evidence file. Only aggregate private counts are reported.

## Verified GitHub account and repository counts (2026-12-17)

Queried via `gh api users/niklas-heer` and `gh api graphql` (`ownerAffiliations: [OWNER]`):

- Account created: `2012-07-02T12:49:29Z`, numeric GitHub ID `1914063`.
- Followers: `111`.
- Total owned repositories: `133` (`99` original, `34` forks).
- Public repositories reported by `/users/niklas-heer`: `93` (`59` original public, `34` public forks).
- Original repositories breakdown after the 2026-12-17 archive pass:
  - Total: `99` (`51` active, `48` archived).
  - Public: `59` (`34` active, `25` archived).
  - Private: `40` (`17` active, `23` archived).
- Total stars across original repositories: `915` (top public: `speed-comparison` 754, `tdx` 72, `pocketcasts-stats` 21, `kipferl` 16, `dotfiles` 15).
- Trailing 12-month contributions (`contributionsCollection`): `6,655` total (`4,957` commits, `288` pull requests, `18` issues, `1,358` restricted/private).
- Earliest public original repositories:
  - `awesome-password-change` (PHP), created `2012-08-14T15:18:10Z`, last pushed `2012-08-14T15:55:26Z` (37 minutes later), archived 2026-12-17.
  - `CleanUp` (Python), created `2012-09-10T15:08:32Z`, archived 2026-12-17.
  - `NewCremaModul` (Python), created `2012-09-10T18:38:35Z`, archived 2026-12-17.
  - `Forge-AdvancedWhitelist` (Java), created `2013-06-22T10:41:40Z`, archived 2026-12-17.
  - `AwesomeCleaner` (CoffeeScript), created `2013-12-04T16:58:31Z`, archived 2026-12-17.
- Per-year original repositories (`all active / all archived` and `public active / public archived`):
  - 2012: 0/3 (pub 0/3)
  - 2013: 0/2 (pub 0/2)
  - 2014: 0/1 (pub 0/1)
  - 2015: 3/6 (pub 0/5)
  - 2016: 3/8 (pub 3/5)
  - 2017: 0/8 (pub 0/4)
  - 2018: 2/8 (pub 2/5)
  - 2019: 3/4 (pub 2/0)
  - 2020: 1/0 (pub 1/0)
  - 2021: 0/1 (pub 0/0)
  - 2022: 0/0 (pub 0/0)
  - 2023: 0/1 (pub 0/0)
  - 2024: 1/1 (pub 0/0)
  - 2025: 9/2 (pub 6/0)
  - 2026: 29/3 (pub 20/0)
- Primary language shift across original repositories:
  - 2012–2019 (51 repos): Python 9, Other/Config 7, JavaScript 6, Shell 6, CSS 5, PHP 4, HTML 4, TeX 3, Makefile 2, Java 1, CoffeeScript 1, TypeScript 1, Jupyter Notebook 1, Astro 1.
  - 2025–2026 (43 repos): Rust 17 (15 in 2026), TypeScript 9, JavaScript 5, Python 4, Go 3, Other/Config 2, Dockerfile 1, Ruby 1, Swift 1.
- `morrow-lang/morrow` is a public organization repository outside the 99 personal repos owned by `niklas-heer`; noted explicitly in the text.

## Triage and archival cleanup (2026-12-16/17)

- 97 unarchived original repositories were classified in Niklas's private portfolio dashboard (2 older originals were already archived on GitHub before this session; 34 forks stay muted separately):
  - `41` Maintained (Active)
  - `2` Stable (Fine as it is)
  - `8` Dormant (Stale: 3 public, 5 private)
  - `46` Archived (24 public, 22 private; 0 open tasks; 1 open issue across all 46)
- `niklas-heer/simpleShot#1` (opened 2015-01-23, requesting a `maxPicture` FTP limit) was closed as `not planned` with a closing note referencing the FTP `path` cleanup workaround before archiving.
- All 46 archive candidates were archived on GitHub via `gh repo archive --yes` and verified via GraphQL (`46 of 46` `isArchived: true`, `0` remaining open issues).
- Seven of the 24 archived public repositories (`Google-Tasks-Evolved`, `php7-compatibility-checker`, `learning-r`, `simpleShot`, `the-lost-son`, `dvocc16`, `dvoc17`) still have live demos linked from `https://nheer.io/`.

## Live GitHub Search API benchmarks (2026-12-17)

All filtered queries returned `incomplete_results: false`:

- `type:user created:<2012-07-02`: `1,662,239`
- `type:user followers:>=111`: `138,502`
- `type:user followers:>=10`: `2,252,555`
- `type:user followers:>=1`: `20,221,981`
- `type:user repos:>=93`: `320,395`
- `stars:>=10` (public repos): `3,000,094`
- `stars:>=72` (public repos): `649,517`
- `stars:>=754` (public repos): `87,779`

Unfiltered platform totals (`incomplete_results: true`, explicitly labeled as estimates in the figure caption):

- `type:user`: `172,569,300`
- `stars:>=0` (public repos): `367,740,042`
- External benchmark: GitHub Octoverse 2026 reports more than `225 million` developers globally.

## Visual provenance

- `GithubTimeline.astro`: per-year counts from the GraphQL query above. Interactive toggle (`All originals (99)` / `Public only (59)`); initial static state readable without JavaScript; `<p class="sr-only">` carries the complete per-year table.
- `GithubLanguageShift.astro`: primary language counts from the GraphQL query above on one shared zero-based scale (`max = 17`). Static HTML/CSS.
- `ArticleMetrics` (`triage-outcome`): exact counts from the 2026-12-17 triage session and `gh repo archive` run.
- `GithubStanding.astro`: exact filtered counts from GitHub Search API above plus Octoverse 2026 total. Interactive toggle (`Active peers` default / `All of GitHub`); static initial view shows the active-peer comparison.

## Voice profile used for drafting

Samples read in full:

- `src/content/posts/2026/2026-12-15_hafenkrone.mdx`
- `src/content/posts/2026/2026-09-19_the-repository-between-my-repositories.mdx`
- `src/content/posts/2026/2026-09-20_the-compiler-can-yell-at-somebody-else.mdx`

Observed patterns: concrete date/scene opening without preamble, short 1 to 3 sentence paragraphs, natural contractions, plain sentence-case subject headings (no thesis headings), explicit scope and provenance in figure captions, links to related posts without requiring them as homework, modest first-person framing of limits, no em-dashes, quiet callback ending.

## Open questions for the author

- Confirm whether you want to name any specific reason for the 2020–2024 quiet stretch or keep it as "Life and day-job work happened off GitHub."
- Confirm whether you want to keep the private dashboard unnamed ("a private dashboard") or name it without linking.
