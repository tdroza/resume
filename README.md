# Overview
My CV, defined as JSON and generated/deployed in various formats:
- [HTML](https://tdroza.github.io/resume/)
- [PDF](https://tdroza.github.io/resume/CV.pdf)

# Tools
- HackMyResume
- GitHub Actions
- FRESH Resume Schema

# Build locally

Use Node.js 24 and install the locked dependencies:

```sh
npm ci
npm run build
```

The build analyzes `cv.json`, renders the Positive theme for `out/CV.pdf`,
then renders the Developer theme for `out/index.html`. The PDF must be
generated before the custom theme replaces the HTML. Puppeteer downloads
the browser it needs during installation.

The Developer integration uses `themes/developer-theme/theme.json` and
`src/developer-html.html` to render `cv.json` as a FRESH theme.
`scripts/build-resume-html.js` copies the assets listed in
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

# Deployment

The [GitHub Actions workflow](.github/workflows/pages.yml) builds HTML and PDF
on pull requests and pushes to `master`. Successful builds on `master` deploy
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
