import { CATEGORIES, itemType } from "./constants";

// ---------- formatting ----------
export const fmtKg = (n) => `${(Math.round((n || 0) * 10) / 10).toLocaleString("en-IN")} kg`;
export const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";
export const fmtDateTime = (iso) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })
    : "—";
export const round1 = (n) => Math.round(n * 10) / 10;

// ---------- ids ----------
// Readable sequential ids like REQ-0007, CERT-0003
export function nextId(state, prefix) {
  state.counters[prefix] = (state.counters[prefix] || 0) + 1;
  return `${prefix}-${String(state.counters[prefix]).padStart(4, "0")}`;
}

// ---------- hashing for the audit chain ----------
// cyrb53: small, fast, synchronous string hash. Not cryptographic, but it is
// enough to show how a hash chain detects tampering. In production use SHA-256.
export function hash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

// ---------- request helpers ----------
export function estimateKg(items) {
  return round1(items.reduce((s, it) => s + (itemType(it.type)?.avgKg || 0) * it.qty, 0));
}

// Sum weights per category. Uses verifiedKg on each item when present.
export function kgByCategory(items, field = "verifiedKg") {
  const out = {};
  for (const it of items) {
    const cat = itemType(it.type)?.category;
    const kg = it[field] ?? 0;
    out[cat] = round1((out[cat] || 0) + kg);
  }
  return out;
}

export const categoryName = (code) => CATEGORIES[code]?.name || code;

// ---------- CSV export ----------
export function downloadCSV(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------- images ----------
// Shrinks an uploaded photo so it fits in localStorage (~40 KB each)
export function compressImage(file, maxSize = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.6));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
