// db.js — zero-dependency JSON file "database"
const fs = require("fs");
const path = require("path");

const ANIME_FILE = path.join(__dirname, "data", "animesh.json");
const REVIEWS_FILE = path.join(__dirname, "data", "reviews.json");

function readJSON(file) {
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, "utf-8").trim();
  return raw ? JSON.parse(raw) : [];
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function nextId(rows) {
  return rows.reduce((max, r) => Math.max(max, r.id), 0) + 1;
}

module.exports = {
  getAllAnime: () => readJSON(ANIME_FILE),
  saveAllAnime: (rows) => writeJSON(ANIME_FILE, rows),

  getAllReviews: () => readJSON(REVIEWS_FILE),
  saveAllReviews: (rows) => writeJSON(REVIEWS_FILE, rows),

  nextId,
};
