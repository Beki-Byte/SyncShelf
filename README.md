# SyncShelf – landing page

Static one-page site (HTML, CSS, vanilla JS). No build step, no cookies, no tracking, fonts self-hosted.

## Placeholders to replace

| Placeholder | Where | Replace with |
|---|---|---|
| `FORMSPREE_ENDPOINT_HERE` | `index.html` (form `action`) | Your full Formspree URL, e.g. `https://formspree.io/f/abcdwxyz` |
| `SITE_URL_HERE` | `index.html` (canonical + Open Graph tags) | Your live URL without trailing slash |
| `[NAME]`, `[ADDRESS]`, `[EMAIL]` | `impressum.html`, `privacy.html` | Your legal details |
| `[DATE]` | `privacy.html` | Date of the policy |

Also delete the yellow template note at the bottom of `privacy.html`.

## Publish on GitHub Pages

Settings → Pages → Source: "Deploy from a branch" → branch `main`, folder `/ (root)`.

Fonts: Open Font License (see `assets/fonts/OFL-*.txt`).
