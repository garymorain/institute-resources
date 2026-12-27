# Starkville and Tupelo Institute of Religion

Class resources, scripture study guides, prophetic insights, and schedules for Young Single Adult (YSA) Institute classes in Starkville and Tupelo, Mississippi.

**Live site:** https://institute.garymorain.com/

> *This is not an official website of The Church of Jesus Christ of Latter-day Saints.*

## Tech Stack

- **Static Site Generator:** [Zensical](https://zensical.org/)
- **Hosting:** GitHub Pages (deployed via GitHub Actions on push to `main`)
- **Analytics:** [GoatCounter](https://www.goatcounter.com/) (cookieless, privacy-friendly)

## Project Structure

```text
.
├── .github/workflows/docs.yml       # Build & deploy workflow for GitHub Pages
├── docs/
│   ├── CNAME                        # Custom domain (institute.garymorain.com)
│   ├── index.md                     # Home page
│   ├── starkville/index.html        # Redirect to Starkville class schedule
│   ├── tupelo/index.html            # Redirect to Tupelo class schedule
│   ├── stylesheets/extra.css        # Custom theme styles
│   └── rel-430-doctrines-of-the-gospel/
│       ├── index.md                 # Course overview
│       ├── starkville-schedule.md   # Starkville class schedule
│       ├── tupelo-schedule.md       # Tupelo class schedule
│       ├── lesson-01.md             # Lesson 1: Divine Truth
│       ├── lesson-02.md             # Lesson 2: Revelation: Avenue to Truth
│       ├── lesson-03.md             # Lesson 3: God the Eternal Father
│       ├── lesson-04.md             # Lesson 4: Jesus Christ, the Son of God
│       ├── lesson-05.md             # Lesson 5: The Holy Ghost
│       └── lesson-06.md             # Lesson 6: Our Premortal Life
├── overrides/
│   └── main.html                    # Template override for GoatCounter analytics
└── zensical.toml                    # Site configuration and navigation
```

## Short URLs

Static HTML redirect pages allow students to reach class schedules using short URLs:

- **Starkville Schedule:** https://institute.garymorain.com/starkville/ → `/rel-430-doctrines-of-the-gospel/starkville-schedule/`
- **Tupelo Schedule:** https://institute.garymorain.com/tupelo/ → `/rel-430-doctrines-of-the-gospel/tupelo-schedule/`

## Local Development

### First-Time Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install zensical
```

### Run the Preview Server

```bash
source .venv/bin/activate
zensical serve
```

Then open http://localhost:8000 in your browser. The server watches for file changes and reloads automatically.

### Test a Clean Production Build

```bash
source .venv/bin/activate
zensical build --clean
```

## Adding or Updating Content

1. Edit existing Markdown files or create new ones under `docs/`.
2. Add any new pages to the `nav` section in `zensical.toml`.
3. Preview your changes locally with `zensical serve`.
4. Commit and push to `main` to publish automatically.

## Deployment & Analytics

- **Deployment:** Every push to `main` triggers `.github/workflows/docs.yml`, which builds the site into `site/` and deploys it to GitHub Pages at https://institute.garymorain.com/.
- **Analytics:** Cookieless pageview tracking is configured in `overrides/main.html` using GoatCounter, including a hook for Zensical's instant navigation (`navigation.instant`). Local preview visits on `localhost` are ignored automatically.
