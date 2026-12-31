# nheer.io

Personal website and blog, built with Astro and Tailwind CSS, served by a Cloudflare Worker.

Read [README.md](README.md) for setup and development, and [docs/cloudflare.md](docs/cloudflare.md) for hosting, page views, deploys and secrets.

- Install [mise](https://mise.jdx.dev/getting-started.html) first; it owns the toolchain versions for this checkout.
- Content and site code are the normal working area. Treat `docs/` runbooks as the source of truth for deployment procedure.
- Once a new post has a subject, create a wide 4:1 pixel art header that illustrates it. Match the examples in `src/assets/scenes/`, keep the focal point near the center for phone crops, and omit lettering. Save it there as a WebP and set `scene` in the post frontmatter to its filename without the extension. Check the post, blog thumbnail and social preview image.
- Posts from 2025 onward carry Inky's per-section lines in their frontmatter. When writing or restructuring a post, follow `.agents/skills/inky-heckles/SKILL.md` (also linked from `.claude/skills/`) before opening the preview; a published post with missing or stale lines fails the unit tests.
- Keep credentials in 1Password. Never commit a resolved token, a `.env` file, or database output.

## Credentials

Building, testing, `astro dev`, `scripts/sync-cv.mjs` and `scripts/sync-projects.mjs` need no credentials. `scripts/inky-heckle.ts` needs `OPENROUTER_API_KEY` to write lines; its `--check` mode does not.

The live data syncs run in the Worker, and GitHub Actions deploys the site. [docs/cloudflare.md](docs/cloudflare.md) lists the secrets for both.
