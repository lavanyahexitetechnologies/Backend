// server.js — zero external dependencies, pure Node.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const db = require("./db");

const PORT = process.env.PORT || 4000;
const VALID_GENRES = ["action", "fantasy", "slice", "romance", "mystery"];
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function sendJSON(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => (raw += chunk));
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  let filePath = pathname === "/" ? "/index.html" : pathname;
  filePath = path.join(PUBLIC_DIR, filePath);

  // prevent path traversal
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(data);
  });
}

async function handleApi(req, res, pathname, query) {
  const parts = pathname.split("/").filter(Boolean); // ["api","anime", ":id", "reviews"]

  // GET /api/anime
  if (req.method === "GET" && parts.length === 2) {
    let rows = db.getAllAnime();

    const genre = query.get("genre");
    const search = query.get("search");
    const sort = query.get("sort") || "id";
    const order = (query.get("order") || "asc").toLowerCase();

    if (genre && genre !== "all") rows = rows.filter((a) => a.genre === genre);
    if (search) {
      const s = search.toLowerCase();
      rows = rows.filter((a) => a.title.toLowerCase().includes(s));
    }

    const allowedSort = ["id", "title", "rating", "genre"];
    const sortCol = allowedSort.includes(sort) ? sort : "id";
    rows = [...rows].sort((a, b) => {
      if (a[sortCol] < b[sortCol]) return order === "desc" ? 1 : -1;
      if (a[sortCol] > b[sortCol]) return order === "desc" ? -1 : 1;
      return 0;
    });

    return sendJSON(res, 200, { count: rows.length, results: rows });
  }

  // POST /api/anime
  if (req.method === "POST" && parts.length === 2) {
    const body = await readBody(req);
    const { title, genre, episodes, rating, image, description } = body;

    if (!title || !genre || !episodes) {
      return sendJSON(res, 400, { error: "title, genre and episodes are required" });
    }
    if (!VALID_GENRES.includes(genre)) {
      return sendJSON(res, 400, { error: `genre must be one of: ${VALID_GENRES.join(", ")}` });
    }

    const rows = db.getAllAnime();
    const newAnime = {
      id: db.nextId(rows),
      title,
      genre,
      episodes: String(episodes),
      rating: rating || 0,
      image: image || null,
      description: description || null,
    };
    rows.push(newAnime);
    db.saveAllAnime(rows);
    return sendJSON(res, 201, newAnime);
  }

  // routes with an :id  -> /api/anime/:id  or /api/anime/:id/reviews
  if (parts.length >= 3) {
    const id = Number(parts[2]);
    const rows = db.getAllAnime();
    const anime = rows.find((a) => a.id === id);

    // POST /api/anime/:id/reviews
    if (req.method === "POST" && parts[3] === "reviews") {
      if (!anime) return sendJSON(res, 404, { error: "Anime not found" });
      const body = await readBody(req);
      const { author, rating, comment } = body;
      if (!author || !rating) {
        return sendJSON(res, 400, { error: "author and rating are required" });
      }
      if (rating < 1 || rating > 5) {
        return sendJSON(res, 400, { error: "rating must be between 1 and 5" });
      }
      const reviews = db.getAllReviews();
      const newReview = {
        id: db.nextId(reviews),
        anime_id: id,
        author,
        rating,
        comment: comment || null,
        created_at: new Date().toISOString(),
      };
      reviews.push(newReview);
      db.saveAllReviews(reviews);
      return sendJSON(res, 201, newReview);
    }

    if (!anime) return sendJSON(res, 404, { error: "Anime not found" });

    // GET /api/anime/:id
    if (req.method === "GET" && parts.length === 3) {
      const reviews = db.getAllReviews().filter((r) => r.anime_id === id);
      return sendJSON(res, 200, { ...anime, reviews });
    }

    // PUT /api/anime/:id
    if (req.method === "PUT" && parts.length === 3) {
      const body = await readBody(req);
      if (body.genre && !VALID_GENRES.includes(body.genre)) {
        return sendJSON(res, 400, { error: `genre must be one of: ${VALID_GENRES.join(", ")}` });
      }
      const updated = {
        ...anime,
        ...body,
        episodes: body.episodes !== undefined ? String(body.episodes) : anime.episodes,
      };
      const idx = rows.findIndex((a) => a.id === id);
      rows[idx] = updated;
      db.saveAllAnime(rows);
      return sendJSON(res, 200, updated);
    }

    // DELETE /api/anime/:id
    if (req.method === "DELETE" && parts.length === 3) {
      const filtered = rows.filter((a) => a.id !== id);
      db.saveAllAnime(filtered);
      res.writeHead(204, { "Access-Control-Allow-Origin": "*" });
      return res.end();
    }
  }

  return sendJSON(res, 404, { error: "Route not found" });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;
  console.log(`${new Date().toISOString()} ${req.method} ${pathname}`);

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  if (pathname.startsWith("/api/")) {
    try {
      await handleApi(req, res, pathname, url.searchParams);
    } catch (err) {
      console.error(err);
      sendJSON(res, 400, { error: err.message || "Bad request" });
    }
    return;
  }

  serveStatic(req, res, pathname);
});

server.listen(PORT, () => {
  console.log(`Animesh server running at http://localhost:${PORT}`);
  console.log(`Frontend served from /public, API at /api/anime`);
});
