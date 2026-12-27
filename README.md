# Ancient Philosophia

An open-source educational website for learning ancient history and languages, covering civilizations from Sumer to Rome.

**Deployed at [ancient-philosophia.org](https://ancient-philosophia.org)**

## Overview

This site offers scholarly but accessible content for self-directed adult learners interested in the ancient world. It covers:

- **38 civilizations** — from Sumer (c. 4500 BCE) through the Roman Empire (27 BCE – 476 CE)
- **24 ancient languages** — from Middle Egyptian and Akkadian to Classical Latin and Koine Greek
- **59 myths & religions** — pantheons, epics, deities, and religious traditions across cultures
- **12 writing systems** — comparison of cuneiform, hieroglyphs, Linear scripts, alphabets
- **43 poems & hymns** — Homeric Hymns, Sappho, Pindar, Horace, and Near Eastern texts
- **15 artifact collections** — museums and archaeological sites for exploration
- **24 learning resources** — curated databases and scholarly tools
- **Interactive mindmap** — guided study paths organized by region and difficulty
- **Product roadmap** — planned features including maps, quizzes, and community tools

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Astro](https://astro.build) 7 (static-first, content collections with glob loaders) |
| Styling | [Tailwind CSS](https://tailwindcss.com) v4 (CSS-first config via `@theme inline`) |
| Content | MDX with Zod-validated schemas, 6 content collections |
| Deployment | [Cloudflare Workers](https://workers.cloudflare.com) via Wrangler |
| Secrets | [dotenvx](https://dotenvx.com) encrypted `.env.production` |

## Getting Started

**Requirements:** Node 24 or 26, pnpm 10+ (it switches to the version pinned in `package.json`)

```bash
# Install dependencies
pnpm install

# Start dev server at localhost:4321
pnpm dev

# Build for production
pnpm build

# Preview production build locally
pnpm preview

# Create a new article from the template
pnpm new:article myths my-slug "My Title"
```

## Checks

```bash
pnpm check
```

This is everything CI runs, in about 75 seconds: type check, a test of the article template, the production build, and a check of the built site (internal links, search index, security headers).

Coding agents and new contributors: see [AGENTS.md](AGENTS.md) for the layout, conventions and known pitfalls.

## Deployment

Deploys are manual. GitHub Actions only runs checks.

```bash
pnpm install --frozen-lockfile
pnpm run deploy
```

`pnpm run deploy` runs `pnpm check`, then decrypts `.env.production` with dotenvx and passes `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` to `wrangler deploy`. If a check fails, nothing is deployed.

- The `run` is required: `pnpm deploy` is a different, built-in pnpm command.
- The private key must be in `.env.keys`, or in the `DOTENV_PRIVATE_KEY_PRODUCTION` environment variable.
- To see what would be uploaded without credentials or changes: `pnpm build && pnpm deploy:dry-run`.
- To undo a bad deploy, go back to the previous version: `pnpm dotenvx run -f .env.production -- wrangler rollback`.

**One-time setup (for repo maintainers):**

```bash
# 1. Copy and fill in credentials
cp .env.example .env.production
# Edit with real CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID

# 2. Encrypt in-place (creates .env.keys with the private key)
pnpm encrypt

# 3. Commit .env.production (safe: the values are encrypted)
git add .env.production
git commit -m "chore(env): add encrypted .env.production"

# 4. .env.keys is on your local machine only — NEVER commit it. Keep a backup:
#    without it .env.production cannot be decrypted
```

## Project Structure

```
src/
├── components/        # Astro components (Nav, Footer, SEOHead, ImageLightbox)
├── content/
│   ├── civilizations/ # 38 MDX entries
│   ├── languages/     # 24 MDX entries
│   ├── myths/         # 59 MDX entries (pantheons, epics, deities, heroes)
│   ├── poems/         # 43 MDX entries (hymns, odes, lyric)
│   ├── artifacts/     # 15 MD entries (museums and archaeological sites)
│   └── resources/     # 24 MD entries (learning resources)
├── layouts/           # BaseLayout.astro
├── lib/               # citation-health.ts (typed access to citation scores)
├── pages/
│   ├── civilizations/ # Index + dynamic [...slug] routes
│   ├── languages/     # Index + dynamic [...slug] routes
│   ├── myths/         # Index + dynamic [...slug] routes with ToC
│   ├── artifacts/     # Image gallery with lightbox
│   ├── writing-systems/ # Comparison table and evolution
│   ├── mindmap/       # Learning mindmap & study paths
│   ├── faq/           # FAQ page (missing content, error reporting, etc.)
│   ├── resources/     # Resource directory
│   └── roadmap/       # Product roadmap
└── styles/            # global.css (Tailwind theme + custom styles)
```

## Design

Dark by default, with a light theme, using an ancient Greek color palette (defined in `src/styles/global.css`):

- **Attic Red** `#8B3A2A` / `#B85442` — primary accent
- **Gold Leaf** `#c9a84c` — headings and highlights
- **Terracotta** `#c1604e` — decorative accent
- **Aegean Blue** `#2a6478` — links and interactive elements
- **Bronze** `#6d7c3e` — success states
- **Marble** `#d4cfc6` — borders and dividers
- **Dark backgrounds** — nested layers from `#0f0f14` (primary) to `#1e1e2e` (card)

All colors defined as CSS custom properties (`--color-*`) for easy theming.

## Citation Health Evaluation

We use automated semantic similarity evaluation to verify that citations actually match paragraph content. The tool uses a cross-encoder model (`cross-encoder/stsb-roberta-base`) to score each (paragraph, reference) pair — see [FAQ: How we verify citations](https://ancient-philosophia.org/faq/#semantic-evaluation) for full details.

### Setup (requires [uv](https://docs.astral.sh/uv/getting-started/installation/))

```bash
# Install uv (if not already installed)
curl -LsSf https://astral.sh/uv/install.sh | sh

# Run the evaluator (uv handles the venv and dependencies automatically)
uv run --project scripts scripts/citation-health-evaluator.py
```

### Commands

```bash
# Evaluate only (read-only, prints report)
uv run --project scripts scripts/citation-health-evaluator.py

# Evaluate and update MDX files (downgrades failing citations)
uv run --project scripts scripts/citation-health-evaluator.py --write
```

**`--write` mode** downgrades citation statuses that fail semantic evaluation:
- Green paragraphs whose cited reference scores below 0.25 → **yellow**
- Yellow paragraphs where no reference scores above 0.20 → **red**

The full report is saved to `scripts/citation-health-report.json` (gitignored). The per-article summary goes to `scripts/citation-health-summary.json`; commit it, because the site is built from it.

To check that the URLs in the reference lists still respond:

```bash
uv run --project scripts scripts/link-check.py
```

> **Note:** This evaluation is imperfect — it compares paragraph text against short bibliographic reference strings, not full-text sources. We are constantly improving the method and welcome suggestions. See [FAQ](https://ancient-philosophia.org/faq/#semantic-evaluation) for details.

## Content Standards

- **Tone**: Scholarly but accessible — for self-directed adult learners
- **Sources**: Peer-reviewed scholarship and major digital humanities projects
- **Scope**: Every article includes a "Learning Resources" section
- **Key references**: ORACC, CDLI, Perseus Digital Library, TLA, Logeion, Pleiades, Beazley Archive, ETCSL, ISAC (Oriental Institute)

## Contributing

Contributions are welcome! See the [Roadmap](/roadmap) for planned features and join us on [GitHub](https://github.com/shc261392/ancient-philosophia).

### How to contribute:

- **Content**: Write or improve civilization, language, or myth articles
- **Features**: Fix bugs, improve accessibility, or optimize performance
- **Resources**: Add new learning resources or update links
- **Reporting**: Found an error? See the [FAQ](/faq#report-error) for how to report it

## Support

For questions, corrections, or to report misleading information, please:

- **Visit the [FAQ](/faq)** for common questions
- **Open an issue** on [GitHub](https://github.com/shc261392/ancient-philosophia/issues)
- **Email** support@ancient-philosophia.org

## License

Site code is licensed under [GPL-3.0](LICENSE). External content retains its original license with proper attribution.
