# Henbane Books

Website for Henbane Books: rare and out-of-print books, sold through AbeBooks.

- **Edit the site** at `/admin/` (Sveltia CMS): books, photos, "Some available titles", collections and the contact email. Each save is a commit to `master`.
- **GitHub Actions builds and publishes** the site on every push (`.github/workflows/deploy.yml`), in about a minute.

## Layout

| Path                                                | What it is                                              |
| --------------------------------------------------- | ------------------------------------------------------- |
| `content/data/*.json`                               | One file per book                                       |
| `content/photos/`                                   | Book photos (1200 px WebP)                              |
| `content/site.json`                                 | Contact email and the three featured titles             |
| `content/collections.json`                          | Collections, and the AbeBooks categories behind each    |
| `content/images/`                                   | Other images used in pages (the About poster)           |
| `index.njk`, `titles.njk`, `about.njk`, `books.njk` | Pages (Eleventy, Nunjucks)                              |
| `_data/catalogue.js`                                | Reads `content/` and prepares everything the pages list |
| `_includes/base.njk`                                | Shared header, footer and page shell                    |
| `admin/`                                            | The admin page and its settings                         |

## Preview locally

```
npm install
npm start
```

Then open http://localhost:8080.

## Deploying

- Pushes to `master` build and publish the site (Settings › Pages › Source: GitHub Actions).
- The `github-pages` environment (Settings › Environments) only allows deployments from `master`.
  If the branch is ever renamed, update that rule, the workflow (`.github/workflows/deploy.yml`) and `backend.branch` in `admin/config.yml`.
