// Henbane Books: everything the pages show, built from the files in content/.
// Runs only when the site is built. Book data is never sent to the browser as JSON:
// every page is written out as finished HTML.
//
//   content/data/*.json        one file per book (edited on the admin page)
//   content/photos/            book photos (1200 px WebP, uploaded on the admin page)
//   content/site.json          contact email and the "Some available titles" picks
//   content/collections.json   collection names and the AbeBooks categories behind them
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const CONTENT = "content";
const RECENT_COUNT = 8;
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const text = (v) => (v == null ? "" : String(v).trim());
const sentence = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) + "." : "");
const aud = (n) => "A$" + Number(n).toLocaleString("en-AU", { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 });
const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/['’]/g, "");
const slugify = (s, max = 60) => {
  const slug = plain(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug.length <= max ? slug : slug.slice(0, max).replace(/-[^-]*$/, "");
};
// A to Z ignores a leading "The", "A" or "An", accents and punctuation
const sortKey = (title) => plain(title).replace(/^(the|a|an)\s+/, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// The AbeBooks listing number is the long number in the book's AbeBooks address
const listingNumber = (url) => (text(url).match(/(\d{6,})(?!.*\d{6,})/) || [])[1] || "";

// Width and height from a WebP file's header, so photos don't make the page jump as they load
function webpSize(file) {
  try {
    const fd = fs.openSync(file, "r"); const b = Buffer.alloc(30); fs.readSync(fd, b, 0, 30, 0); fs.closeSync(fd);
    if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") return {};
    const chunk = b.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") { const bits = b.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
  } catch { /* missing or unreadable photo: shown without a size */ }
  return {};
}

function toBook(raw, file, collections) {
  const id = listingNumber(raw.abebooks_url);     // empty if the buying link isn't an AbeBooks listing
  const title = text(raw.title);
  if (!title) { console.warn(`[catalogue] skipped ${file}: it has no title`); return null; }
  const year = text(raw.year), publisher = text(raw.publisher), illustrator = text(raw.illustrator), signed = text(raw.signed);
  const by = text(raw.author) || (illustrator ? `Illustrated by ${illustrator}` : "");
  const format = [text(raw.binding), raw.first_edition ? "first edition" : "", signed ? (signed.startsWith("Inscribed") ? "inscribed" : "signed") : ""]
    .filter(Boolean).join(", ");
  const photos = (raw.photos || []).map(text).filter(Boolean)
    .map((src) => ({ src: src.startsWith("/") ? src : "/" + src, ...webpSize(path.join(".", src)) }));
  const key = sortKey(title);
  const first = key.charAt(0).toUpperCase();
  const price = Number(raw.price);
  const book = {
    file, id, title, by,
    available: raw.available !== false && Number.isFinite(price),
    abebooks: text(raw.abebooks_url),
    path: `/books/${[slugify(title) || "book", id].filter(Boolean).join("-")}/`,
    photos,
    cover: photos[0]?.src || "",
    priceText: Number.isFinite(price) ? aud(price) : "",
    shelfBy: [by, publisher.split(",")[0], year].filter(Boolean).join(", "),
    rowBy: [by, year].filter(Boolean).join(", "),
    meta: [[publisher, year].filter(Boolean).join(", "), [sentence(format), sentence(text(raw.condition))].filter(Boolean).join(" ")].filter(Boolean),
    details: [
      ["Publisher", publisher], ["Year", year], ["Binding", text(raw.binding)], ["Edition", text(raw.edition)],
      ["Condition", text(raw.condition)], ["Dust jacket", text(raw.dust_jacket)], ["Illustrator", illustrator], ["Signed", signed],
      ...(raw.other_details || []).map((d) => [text(d.label), text(d.value)]),
      ["Inventory number", text(raw.inventory_number)],
    ].filter(([label, value]) => label && value).map(([label, value]) => ({ label, value })),
    description: text(raw.description).split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean),
    sortKey: key,
    letter: /[A-Z]/.test(first) ? first : "#",
  };
  const categories = (raw.categories || []).map(text);
  book.collections = collections.filter((c) =>
    c.categories.some((cat) => categories.includes(cat)) ||
    (c.includes.includes("first_edition") && raw.first_edition === true) ||
    (c.includes.includes("signed") && Boolean(signed)))
    .map(({ slug, name }) => ({ slug, name }));
  book.summary = [`${title}${by ? `, ${by}` : ""}`, book.meta.join(" "), book.available ? `${book.priceText} at Henbane Books.` : ""]
    .filter(Boolean).join(". ").replace(/\.\./g, ".").slice(0, 300);
  return book;
}

// When each book file first appeared in git: file name -> unix time. Empty if git history isn't there.
function addedTimes() {
  const times = new Map();
  try {
    const out = execFileSync("git", ["-c", "core.quotePath=false", "log", "--no-renames", "--diff-filter=A", "--format=@%ct", "--name-only", "--", "content/data"],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
    let t = 0;
    for (const line of out.split("\n")) {
      if (line.startsWith("@")) t = Number(line.slice(1));
      else if (line.endsWith(".json")) { const f = path.basename(line, ".json"); if (!times.has(f)) times.set(f, t); }
    }
  } catch { console.warn("[catalogue] git history not available: Recently listed falls back to AbeBooks order"); }
  return times;
}

export default function () {
  const site = readJson(path.join(CONTENT, "site.json"));
  const collections = (readJson(path.join(CONTENT, "collections.json")).collections || [])
    .map((c) => ({ name: text(c.name), slug: slugify(text(c.name)), categories: (c.categories || []).map(text), includes: c.includes || [] }))
    .filter((c) => c.name && c.slug);
  const dir = path.join(CONTENT, "data");
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()
    .map((f) => { try { return toBook(readJson(path.join(dir, f)), path.basename(f, ".json"), collections); }
                   catch (e) { console.warn(`[catalogue] skipped ${f}: ${e.message}`); return null; } })
    .filter(Boolean)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey) || a.title.localeCompare(b.title));

  // Never drop a book. Two books with the same AbeBooks link are both listed (with a warning in the
  // build log, as it's usually a pasting mistake); if two would get the same page address, the later
  // one gets a number added so both pages exist.
  const byListing = new Map(), paths = new Set();
  for (const b of all) {
    if (b.id && byListing.has(b.id)) console.warn(`[catalogue] ${b.file} has the same AbeBooks link as ${byListing.get(b.id)}`);
    else if (b.id) byListing.set(b.id, b.file);
    let path = b.path, n = 2;
    while (paths.has(path)) path = b.path.replace(/\/$/, `-${n++}/`);
    paths.add(path); b.path = path;
  }
  const unique = all;
  const books = unique.filter((b) => b.available);              // only books for sale are listed
  const byFile = new Map(books.map((b) => [b.file, b]));

  // Newest first: by when each book's file was first added to the repo (git history), then by
  // AbeBooks listing number (those go up over time; all the books brought over from AbeBooks
  // arrived in one commit, so this keeps them in listing order).
  const added = addedTimes();
  const recent = [...books].sort((a, b) => (added.get(b.file) || 0) - (added.get(a.file) || 0) || (Number(b.id) || 0) - (Number(a.id) || 0))
    .slice(0, RECENT_COUNT);
  const featured = (site.featured || []).map((f) => byFile.get(String(f))).filter(Boolean);
  const listed = collections.filter((c) => books.some((b) => b.collections.some((bc) => bc.slug === c.slug)))
    .map(({ slug, name }) => ({ slug, name }));

  const order = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const letters = order.map((letter) => ({ letter, id: letter === "#" ? "num" : letter, books: books.filter((b) => b.letter === letter) }))
    .filter((g) => g.books.length);
  const present = new Set(letters.map((g) => g.letter));
  const letterIndex = order.filter((l) => l !== "#" || present.has("#"))
    .map((letter) => ({ letter, id: letter === "#" ? "num" : letter, present: present.has(letter) }));

  return { site, all: unique, books, recent, featured, collections: listed, letters, letterIndex, year: new Date().getFullYear() };
}
