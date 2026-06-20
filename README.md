# Animesh — Backend + Frontend (zero dependencies)

A complete, self-contained anime catalog app: a pure Node.js backend
(no `npm install` needed — no Express, no SQLite, no third-party packages)
that also serves your frontend, plus the catalog page wired to call the API.

## Run it

```bash
cd backend
node server.js
```

Open **http://localhost:4000/catalog.html** in your browser. That's it —
nothing to install.

The server runs on port `4000` by default. Change it with:
```bash
PORT=5000 node server.js
```

## What changed from before

- **No dependencies.** Earlier version used Express + better-sqlite3, but
  this sandbox (and possibly your machine) couldn't reach the npm registry.
  This version uses only Node's built-in `http` and `fs` modules — it just runs.
- **Data storage**: a JSON file (`data/animesh.json`) instead of a real
  database. Simple, human-readable, good enough for a project like this.
  Swap in a real DB later if you need concurrent writes at scale.
- **`public/` folder**: the server serves your frontend files directly, so
  frontend + backend run from one process, one port.
- **`catalog.html` + `script.js`**: updated to `fetch("/api/anime")` and
  render cards dynamically instead of hardcoding all 12 anime in the HTML.

## ⚠️ You still need to add

- **`public/index.html`** — copy your existing homepage file in here unchanged
  (I didn't touch it, no need to).
- **`public/images/`** — copy your existing images folder in here (the actual
  `.jpg` files weren't part of what you pasted to me, so they're not included).

Folder should look like:
```
backend/
├── server.js
├── db.js
├── data/
│   ├── animesh.json     (12 seeded anime)
│   └── reviews.json
└── public/
    ├── index.html        ← you add this
    ├── catalog.html       ✓ included, now API-driven
    ├── styles.css          ✓ included, unchanged
    ├── script.js            ✓ included, now fetches from API
    └── images/             ← you add this folder
```

## API Reference

### `GET /api/anime`
Query params (all optional, combinable):
| Param  | Example          | Description                           |
|--------|------------------|----------------------------------------|
| genre  | `?genre=action`  | filter by genre                        |
| search | `?search=naruto` | case-insensitive title search          |
| sort   | `?sort=rating`   | `id` \| `title` \| `rating` \| `genre` |
| order  | `?order=desc`    | `asc` \| `desc`                        |

Genres: `action`, `fantasy`, `slice`, `romance`, `mystery`.

### `GET /api/anime/:id`
Single anime + its reviews.

### `POST /api/anime`
```json
{ "title": "Bleach", "genre": "action", "episodes": "366", "rating": 8.2, "image": "images/bleach.jpg" }
```

### `PUT /api/anime/:id`
Send only the fields you want to change.

### `DELETE /api/anime/:id`
204 on success.

### `POST /api/anime/:id/reviews`
```json
{ "author": "Kenji", "rating": 5, "comment": "Best arc ever." }
```

## Tested

All endpoints (list, filter, search, create, read, update, delete, add review,
validation errors, 404s) were run end-to-end with `curl` while building this
— everything above returns exactly what's documented.
