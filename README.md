# Overview
My CV, defined as JSON and generated/deployed in various formats:
- [HTML](https://tdroza.github.io/resume/)
- [PDF](https://tdroza.github.io/resume/CV.pdf)

# Tools
- Handlebars
- Markdown-it
- Puppeteer
- GitHub Actions
- FRESH Resume Schema

# Build locally

Use Node.js 24 and install the locked dependencies:

```sh
npm ci
npm run build
```

The build validates `cv.json` and reports section counts, renders the Positive theme for `out/CV.pdf`,
then renders the Developer theme for `out/index.html`. The PDF must be
generated before the custom theme replaces the HTML. Puppeteer downloads
the browser it needs during installation.

The shared renderer in `scripts/lib/render-resume.js` reads the FRESH profile
directly. The Developer integration uses `themes/developer-theme/theme.json`
and `src/developer-html.html`. `scripts/build-resume-html.js` copies the assets listed in
`theme.json` into `out` so the published page has its CSS, icons and scripts.

Social links in the banner and Profile section derive their icons from
`social[].network` in `cv.json`: the lowercase value is prefixed with `fa-`
(`GitHub` becomes `fa-github`). Use a brand icon name supported by the bundled
Font Awesome icons. Missing or empty network names use a generic link icon.

The theme's accent colours are CSS custom properties at the top of
`themes/developer-theme/assets/css/styles.css`. The turquoise accent
(`#58B6C9`) was sampled from the predominant colour in the profile image.

Only the assets listed in the Developer theme's `theme.json` are required by
the site. The unused Orbit theme and the upstream demo's RSS, GitHub Calendar
and GitHub Activity plugins have been removed from the repository.

The original Positive PDF stylesheet and an equivalent data template are kept
in `themes/positive`, with the upstream MIT license. The build no longer installs
HackMyResume's pinned dependency tree. The profile JSON, PDF print settings,
Developer design and public URLs are preserved. `npm run analyze` validates the
profile structure and prints section counts; HackMyResume's coverage/keyword
analysis and additional export formats are no longer provided.

Run `npm test` for rendering, private-field, escaping and link-safety regression
checks, and `npm audit --audit-level=low` for the installed dependency audit.
Raw HTML in Markdown fields is escaped. Entries marked `"private": true` are
excluded, and profile URLs are restricted to HTTP/HTTPS.

# Deployment

The [GitHub Actions workflow](.github/workflows/pages.yml) builds HTML and PDF
on pull requests (including stacked PRs) and pushes to `master`. Successful builds on `master` deploy
the `out` directory to GitHub Pages. You can also start the workflow manually
from the repository's **Actions** tab; only runs on `master` deploy.

To switch this repository from Travis CI:

1. In **Settings > Pages > Build and deployment**, set **Source** to
   **GitHub Actions**.
2. Merge the migration into `master` to start the first deployment. If it was
   merged before changing the Pages source, run **Build and deploy resume**
   manually on `master` from the **Actions** tab.
3. Verify the HTML and PDF links above, then disable this repository's Travis
   CI integration and remove any token used only by Travis CI.

If the `github-pages` environment has a deployment branch policy, allow
`master`. Deployment uses GitHub's automatic `GITHUB_TOKEN`; no personal
access token or repository secret is required. The website and PDF keep
their existing URLs. The `gh-pages` branch is no longer updated by this workflow.
