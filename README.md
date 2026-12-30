# Resume + portfolio

Shared YAML drives the general portfolio, two role pages and their matching resumes.

```text
content/          Shared YAML: profile, experience, projects, education, skills, interests
                  options.yaml controls the PDF; portfolio.yaml controls the website
resume/           Python → Jinja/LaTeX → PDF generator, schemas, tests, and docs
  output/         Public cv.pdf, fde.pdf, swe.pdf, resume.json and general LaTeX
  private/        Local master and FDE PDFs and their inputs, ignored by Git
portfolio/        Next.js portfolio adapted from mldangelo/personal-site
```

Edit **`content/*.yaml`**. The website reads these files directly during its
production build, validates them with the resume's existing JSON schema, and
prerenders name/contact details, experience, projects, and education. There is no
duplicate resume data file. Linked text and nested experience bullets are preserved.
The PDF uses the profile `show` flags and `options.yaml`. The website has separate
contact visibility settings in `content/portfolio.yaml`, so a PDF-hidden GitHub
link can still appear on the website.

## Choose a portfolio link

| Audience | Page | Download |
| --- | --- | --- |
| General | `/` | `/resume.pdf` |
| Forward deployed engineering | `/fde/` | `/fde/resume.pdf` |
| Software engineering | `/swe/` | `/swe/resume.pdf` |

The homepage uses `site.resumeVariant: fde` in `content/portfolio.yaml` to share
the FDE resume sections and public download. It keeps its own introduction,
navigation and interests. Remove the setting and rebuild to restore the
general resume and `cv.pdf` at `/resume.pdf`.

Edit **`content/variants/fde.yaml`** to change the FDE page and both FDE PDFs.
This file holds the exact wording and order of the four skill groups, experience
bullets and project descriptions. Edits to the original Word document do not
automatically sync. Vercel rebuilds public PDFs automatically. For local previews, rebuild PDFs after editing.

- `experience` maps each shared company name to an ordered list of `bullets` and
  an optional website-only `summary`. Each bullet needs a unique ID and a list
  of text runs. Use `url` on a run to link its text and `underline: true` for
  explicit underlining. Keep spaces around linked words inside quoted text.
  Dates, roles, locations and education remain shared.
- `skillGroups` supplies ordered labels and items. `projects` lists the shared
  project names in display order. Key `projectTitles` and `projectDescriptions`
  by the shared name to override the displayed title and linked text runs on
  both the website and PDFs. The illustration stays tied to the shared name.
- The website adds `intro`, `description` and job summaries above the expandable
  lists. Multi-bullet FDE jobs show a short overview and expand to show every
  resume bullet in order. A single bullet appears directly without a toggle.
  Explicit summaries can use **bold** via paired `**` markers. The SWE page
  falls back to `summary.swe` and then `summary.general` in `content/experience.yaml`.

The SWE variant still uses `highlights` and `skills` to select shared bullet IDs
and skill names. Its website shows all shared bullets, with selected items first.
Its PDF shows just the selected items. Each role uses either `experience` or
`highlights` and either `skillGroups` or `skills`.

### Machine-readable portfolio

The Next.js build generates `/llms.txt` from the public page selections and
links to `/resume.md`, `/fde/resume.md` and `/swe/resume.md`. Each Markdown
file follows its page's section order, role overrides and website contact
settings. The homepage text is also available at `/llms-full.txt`. All three
pages advertise their Markdown versions and include Person JSON-LD.
The sitemap lists the HTML pages. The robots file allows crawling and points
to the sitemap. Run `npm run build && npm test` in `portfolio/` to check them.

### Private FDE header

To produce an additional local PDF, create `resume/private/fde.yaml` with a single
`header` string. For example, `header: "Local contact note"`. This replaces
the miscellaneous field only in **`resume/private/fde.pdf`**. The public FDE PDF
uses the shared profile. The website copies PDFs only from `resume/output/`.
Removing the private configuration stops future private builds and leaves any
previous private PDF on disk.

A top-level bullet marked `additional: true` is still **public**. It appears on
the website, can be selected for a role PDF, and moves from the general PDF
to Additional Details in the master. All shared YAML and generated JSON are public.

For master-only notes, create `resume/private/details.yaml` locally. Use headings
mapped to lists of strings, for example:

```yaml
Project name:
  - "Implementation detail or outcome"
```

Only the local master includes those notes. Keep this directory and `resume/build/`
out of version control. Rebuild before sharing. Check the page count after editing.

## Build the resume

Requires Python 3.10+ and XeLaTeX ([MacTeX](https://tug.org/mactex/) on macOS,
[MiKTeX](https://miktex.org/download) on Windows). From the repository root:

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r resume/requirements.txt
.venv/bin/python resume/scripts/build_resume.py
```

Open **`resume/output/cv.pdf`**. Add `--watch` to rebuild on edits, or `--no-pdf`
to generate JSON and LaTeX without a compiler. VS Code's **Resume: build** and
**Resume: watch** tasks still work. On Windows use `py -3` and
`.\.venv\Scripts\python.exe` instead of `python3` and `.venv/bin/python`.

See the [resume guide](resume/docs/GUIDE.md) and
[AI-assisted setup prompt](resume/docs/SETUP_PROMPT.md).

## Run the portfolio

Requires Node.js 22.14+ (Node 22 LTS recommended).

```sh
cd portfolio
npm ci
npm run dev
```

Open **http://localhost:3000**. After editing shared YAML, refresh the page;
restart the dev server if a cached page persists. Production commands:

```sh
npm run type-check
npm run build
npm start
```

### Public PDF builds

Vercel previews and production generate all three public PDFs from the deployed
commit before Next.js copies the selected downloads. Push the shared YAML changes.
There is no need to commit new PDFs for the deployment. A failed download,
validation or compilation stops the build before the website is published.

The Vercel build uses Python 3.12 and a checksum-verified TinyTeX distribution
with extra TeX Live packages. Only the downloaded archives are cached across
builds. The compiler and Python dependencies live in a temporary directory.

Local `npm run dev` and `npm run build` still copy existing files from
`resume/output/`. For fresh local PDFs, run
`.venv/bin/python resume/scripts/build_resume.py --public-only` from the repo root.
This skips the private directory entirely. Omit the flag for the usual local
build including the master and optional private FDE PDF. Never commit private files.

## Vercel settings

Import this Git repository as a **Next.js** project with:

- **Root Directory:** `portfolio`
- **Include source files outside of the Root Directory in the Build Step:** enabled
  (required for `content/`, `resume/resume.schema.json`, and `resume/output/cv.pdf`)
- **Install Command:** `npm ci`
- **Build Command:** `portfolio/vercel.json` runs the public generator followed by `npm run build`
- **Output Directory:** Next.js default (`.next`)
- **Node.js:** 22.x

Keep deployments enabled for shared content changes (do not configure an ignored
build step that watches only `portfolio/`). Add **`ishan.jaidka.dev`** to the
project's domains and apply the DNS records Vercel provides. The site already uses
`https://ishan.jaidka.dev` as its canonical metadata URL. See
[Vercel's monorepo documentation](https://vercel.com/docs/monorepos).
This change does not deploy the site or change DNS.

## Checks

From the repository root:

```sh
.venv/bin/python -m unittest discover -s resume/tests
npm --prefix portfolio run type-check
npm --prefix portfolio run build
npm --prefix portfolio test  # Checks the production HTML after building
.venv/bin/python -m pip install "pypdf>=5,<7"  # Only for the PDF integration check
.venv/bin/python resume/tests/verify_fde.py  # Run after both builds
```

## Customize the website

Edit **`content/portfolio.yaml`** for the introduction, portrait, accent colors,
section titles/order, navigation labels, contact visibility, and the experience
disclosure label. Remove an entry from `sections` to hide it; set `navLabel: null` to keep it
out of navigation. The main hero action must target an enabled section.

The `projects` mapping uses exact names from `content/projects.yaml` and holds only
presentation settings (category, illustration, accent, optional image, and link
labels). Project facts and URLs stay in `projects.yaml`. New projects render
automatically even without presentation settings. To replace an illustration with
a real image, put it under `portfolio/public/images/` and add:

```yaml
projects:
  Quieter Cities:
    image:
      src: /images/quieter-cities.webp
      alt: Screenshot of the Quieter Cities reporting page
```

These are optional display fields on an existing entry; retain any other settings
you want. Available illustrations are `city`, `calculator`, and `greenhouse`, with
a generic fallback. The current illustrations are decorative, not screenshots.
The portrait is reused from the latest `portfolio-react` GitHub revision. The same
`hero.portrait` setting drives the hero, circular header avatar, and generated tab
icon. Set `header.showName: false` for an avatar-only header. The toolbar stays pinned and gains a blurred translucent background after scrolling.
On mobile it shows only the circular home portrait and hamburger button; your name
and navigation links appear on desktop. The hamburger opens the starter's right-side
slide-out panel, which closes on navigation, Escape, or an outside click and respects
reduced-motion preferences.

Configuration is validated at build time with `portfolio/portfolio.schema.json`;
unknown fields, missing images, invalid project references, and broken hero section
links fail the build. Resume facts continue to use `resume/resume.schema.json`.
Role titles and portfolio URLs stay on the website. The PDFs use the same four-line header with the name, contact details, location and status, and LinkedIn.

Components are separated into `Template/`, `Projects/`, and `sections/`. Adding a
new section involves creating its component, registering it in
`portfolio/src/components/sections/index.ts`, and adding its id to the config type
and schema. No page layout rewrite is required. Styling lives in the starter's
modular style folders, with this portfolio's adaptations in
`portfolio/app/styles/pages/portfolio.css`.

The portfolio retains the starter's typography, design tokens, page wrapper, and
resume timeline, with the old site's slate/yellow palette and portrait. See
[portfolio provenance](portfolio/UPSTREAM.md) for the source revision and retained
MIT license.
