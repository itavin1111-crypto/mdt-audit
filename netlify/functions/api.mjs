// Backend + database (Netlify Functions + Netlify Blobs) - tanpa server/DB eksternal
// Versi TANPA PASSWORD. Perubahan v4:
//  - list bersyarat (kirim "v" -> jika tidak ada perubahan, balasan hanya beberapa byte)
//  - tulis aman saat banyak pengguna menyimpan bersamaan (retry berbasis ETag)
//  - aksi baru: patch (ubah sebagian field banyak baris), delete banyak, restore (undo)
import { getStore } from "@netlify/blobs";

const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
const reply = (r) => json(r, r.error ? r.status || 409 : 200);
const str = (v, n = 500) => String(v ?? "").trim().slice(0, n);
const bool = (v) => !!v && v !== "false";
const FIELDS = new Set(["d", "i", "t", "n", "e", "f", "g", "h", "cr", "j", "s", "c", "no"]);
const clean = (p = {}) => ({
  d: str(p.d, 30), i: str(p.i, 30), t: p.t === "MDT" ? "MDT" : "IC", n: str(p.n, 120),
  e: bool(p.e), f: bool(p.f), g: bool(p.g), h: bool(p.h), cr: bool(p.cr), j: bool(p.j),
  s: str(p.s || "Pending", 20), c: str(p.c, 120), no: str(p.no, 2000),
});
const ids = (v) => new Set([].concat(v ?? []).map(Number));
const store = () => getStore({ name: "mdt", consistency: "strong" });

// Baca-ubah-tulis dengan ETag: kalau ada orang lain menulis di tengah jalan, ulangi dari awal
async function mutate(fn) {
  const st = store();
  for (let a = 0; a < 10; a++) {
    if (a) await new Promise((r) => setTimeout(r, Math.random() * 60 * a)); // jeda acak agar penulis tidak bentrok lagi
    const cur = await st.getWithMetadata("db", { type: "json" });
    const db = cur?.data || { next: 1, rows: [] };
    const out = fn(db);
    if (out?.error) return out;
    db.v = (db.v || 0) + 1;
    const w = await st.setJSON("db", db, cur?.etag ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (w && w.modified === false) continue;
    return { ok: true, v: db.v, ...out };
  }
  return { error: "Server sibuk, coba lagi", status: 503 };
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Gunakan POST" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Request tidak valid" }, 400); }
  const now = Date.now();

  switch (b.action) {
    case "list": {
      const db = (await store().get("db", { type: "json" })) || { next: 1, rows: [], v: 0 };
      const v = db.v || 0;
      if (b.v && b.v === v) return json({ same: true, v });
      return json({ v, rows: db.rows });
    }
    case "save": {
      const d = b.data || {};
      return reply(await mutate((db) => {
        const o = { ...clean(d), ts: now };
        if (d.id == null) { o.id = db.next++; db.rows.push(o); return { id: o.id, ts: now }; }
        const k = db.rows.findIndex((r) => r.id == d.id);
        if (k < 0) return { error: "Data tidak ditemukan, muat ulang", status: 404 };
        o.id = db.rows[k].id; db.rows[k] = o;
        return { id: o.id, ts: now };
      }));
    }
    case "patch": { // ubah sebagian field pada 1..banyak baris sekaligus
      const S = ids(b.ids);
      const set = Object.fromEntries(Object.entries(b.set || {}).filter(([k]) => FIELDS.has(k)));
      return reply(await mutate((db) => {
        let n = 0;
        db.rows = db.rows.map((r) => (S.has(r.id) ? (n++, { ...clean({ ...r, ...set }), id: r.id, ts: now }) : r));
        return { n };
      }));
    }
    case "delete": {
      const S = ids(b.ids ?? b.id);
      return reply(await mutate((db) => {
        const n = db.rows.length;
        db.rows = db.rows.filter((r) => !S.has(r.id));
        return { n: n - db.rows.length };
      }));
    }
    case "restore": { // urungkan hapus: kembalikan baris dengan ID aslinya
      const L = (Array.isArray(b.rows) ? b.rows : []).slice(0, 2000);
      return reply(await mutate((db) => {
        const have = new Set(db.rows.map((r) => r.id));
        for (const p of L) {
          const id = Number(p.id);
          if (!id || have.has(id)) continue;
          db.rows.push({ ...clean(p), id, ts: now });
          db.next = Math.max(db.next, id + 1);
        }
        return {};
      }));
    }
    case "import": {
      const L = (Array.isArray(b.rows) ? b.rows : []).slice(0, 1000);
      return reply(await mutate((db) => {
        for (const p of L) db.rows.push({ ...clean(p), id: db.next++, ts: now });
        return { n: L.length };
      }));
    }
  }
  return json({ error: "Aksi tidak dikenal" }, 400);
};
