# nheer.io

The source of [nheer.com](https://nheer.com), the personal website and blog of Niklas Heer.
I write there about building developer tools, running a platform and the books I read.

[![The nheer.com preview: Niklas Heer, my website and blog about the tools I build and the books I read](.github/social-preview.png)](https://nheer.com)

- **Posts and reviews** are Markdown and MDX files in `src/content/`, built into static pages.
- **Reading, Listening and Projects** show live data from Hardcover, Pocket Casts and GitHub.
- **Inky**, the purple octopus in the corner, comments on tech headlines.

The site is built with [Astro](https://astro.build/) and [Tailwind CSS](https://tailwindcss.com/).
A Cloudflare Worker serves it. Every three hours the same Worker refreshes the live data in its
D1 database. [docs/cloudflare.md](docs/cloudflare.md) explains what runs where, page views,
deploys and secrets.

## Setup and development

Install [mise](https://mise.jdx.dev/getting-started.html), then run:

```sh
mise trust
mise install
mise run setup
mise run dev
```

`mise.toml` pins the Node.js and Bun versions. Setup installs
dependencies from `package-lock.json` with `npm ci` and installs Playwright's Chromium browser.
Shell activation is optional: `mise run` selects the project runtimes itself.
No global shell changes are needed.

Use `mise tasks` to list commands. Tasks delegate to the existing npm scripts,
so local commands and automated pipelines share the same behavior. Mise does not
automatically load `.env`. See `.env.example` for the optional integrations.

```sh
mise run check                              # Sample-data build, tests, and dependency audit
mise run preview --host 127.0.0.1 --port 4321 # Preview that build
mise run preview:articles --port 4323        # Unpublished articles at /drafts/
mise run new-post "My post title"           # Create a draft without overwriting files
```

## Commands

| Command | Purpose |
| --- | --- |
| `mise run setup` | Install locked dependencies and Chromium |
| `mise run dev` | Start Astro with hot reload |
| `mise run build` | Build the site |
| `mise run build:check` | Build with explicit sample podcast data |
| `mise run preview` | Serve the existing build |
| `mise run check` | Run `build:check`, the full test suite, and dependency audit |
| `mise run audit` | Audit production and development dependencies |
| `mise run test` | Run pipeline, unit, and browser tests against the existing build |
| `mise run test:pipeline` | Test the Worker, the publishing guards and the audit rules |
| `mise run test:unit` | Run mocked data and content tests |
| `mise run test:browser` | Run Playwright browser tests |
| `mise run preview:articles` | Start the local draft preview |
| `mise run new-post "Title"` | Create an unpublished Markdown post |
| `mise run sync:cv` | Import the committed CV artifacts; requires Poppler |
| `mise run sync:projects` | Refresh the Projects statistics snapshot from local checkouts; requires tokei ([docs](docs/projects.md)) |

## Tests and article previews

```bash
mise run build:check   # Explicit sample podcast data; never eligible for publishing
mise run test         # Unit guards + production UI + all six draft visuals, desktop/mobile
mise run preview:articles --port 4323
# Open http://127.0.0.1:4323/drafts/
```

`mise run check` runs the sample-data build, full test suite, and dependency
audit in sequence. The audit includes development dependencies and fails on any
reported vulnerability, including low-severity advisories. The only exceptions
are listed in `scripts/audit.mjs`, each with a reason, a maximum package version
and an expiry date; an exception stops applying once a newer version is installed
or the date passes.
Browser tests start their own preview server on port 4321. If that port is in use,
run `PLAYWRIGHT_PORT=44321 mise run check` to use another port. Ordinary `mise run build` keeps
existing development fallbacks, but its output may lack the podcast data required
by browser checks.

The draft preview runs on localhost and needs no live credentials. New articles
remain `draft: true`; normal builds exclude their routes and RSS entries.
`PREVIEW_DRAFTS=true` enables only the `/drafts/` preview routes, not public post listings.
See `docs/article-dates.md` for the project milestones behind their dates.

Browser checks require a populated podcast page, so missing credentials cannot
silently skip the main dashboard test; use `build:check` for local checks.
Publishing rejects builds made with sample data.

## Dependency maintenance

`@playwright/test` is pinned to one exact version and excluded from Dependabot.
A pipeline test fails if the pin becomes a range.

Dependabot proposes weekly npm and GitHub Actions updates. Minor and patch npm
updates are grouped; major updates remain separate for review. Action references
are pinned to release commits. Dependabot security updates are enabled for the
repository. The `dependabot-merge` job in `.github/workflows/check.yml` squash-merges
a Dependabot pull request once the whole check has passed, if it is a patch or minor
update or fixes a security advisory; other major updates wait for review. The daily
run of the same workflow audits all dependencies and fails on any advisory.

Runtime versions are pinned in `mise.toml`. `mise outdated` checks runtime
updates. Update the pins deliberately, run `mise install` and `mise run setup`,
then verify with `mise run check`. Dependabot does not currently support mise
runtime pins.

## CV downloads and preview

The About page displays the designed CV and offers both published PDF editions.
The CV repository remains the source of truth. After updating it, run its
`mise run check-all` task and commit the generated PDFs, then run here:

```sh
mise run sync:cv                         # Uses ../cv at HEAD
mise run sync:cv /path/to/cv <commit>     # Optional repository and revision
```

The sync requires Poppler (`pdfinfo` and `pdftoppm`; `brew install poppler` on
macOS). It exports only the two committed PDFs, verifies each is one A4 page,
and renders the designed PDF into the inline JPEG preview. It records the source
commit and artifact checksums in `src/data/cv.json`. Uncommitted CV edits are not
included. Commit the resulting website changes together.

These snapshots are checked in, so ordinary website builds need neither the CV
checkout nor Poppler. Downloads are served at `/cv.pdf` and `/cv-ats.pdf`;
the preview links to the full PDF for zooming. Career copy on About is still
maintained separately and should be checked when updating the CV.

## Deployment

Every push to `main` runs the checks in `.github/workflows/check.yml` and then deploys
the Worker to Cloudflare. The live data does not need a deploy: the Worker's cron trigger
refreshes it. See [docs/cloudflare.md](docs/cloudflare.md) for the secrets and a manual sync.

## Tech Stack

- **Framework**: Astro 7
- **Styling**: Tailwind CSS 4; design tokens live in `src/styles/global.css`
- **Type**: Bricolage Grotesque for text, JetBrains Mono for the prompt and code (self-hosted via Fontsource)
- **Code theme**: Tokyo Night (dark) and GitHub Light (light)
- **Syntax Highlighting**: Expressive Code
- **Tooling**: mise, npm (locked installs), Bun (unit tests and scripts)
- **Hosting**: Cloudflare Workers with static assets, and D1 for page views and live data

## License

You may share and adapt this website for non-commercial purposes if you credit me. The code, posts
and pictures are licensed under [CC BY-NC 4.0](LICENSE).

Material from other people, such as book covers and the octopus animation, keeps its own terms. So
do the packages this site uses and code in a post that names a different license.
