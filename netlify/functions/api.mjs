// Backend + database (Netlify Functions + Netlify Blobs) - tanpa server/DB eksternal
import { getStore } from "@netlify/blobs";

// Versi TANPA PASSWORD (tidak ada pengecekan password sama sekali)

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const str = (v, n = 500) => String(v ?? "").trim().slice(0, n);
const bool = (v) => !!v && v !== "false";
const clean = (p = {}) => ({
  d: str(p.d, 30), i: str(p.i, 30), t: p.t === "MDT" ? "MDT" : "IC", n: str(p.n, 120),
  e: bool(p.e), f: bool(p.f), g: bool(p.g), h: bool(p.h), cr: bool(p.cr), j: bool(p.j),
  s: str(p.s || "Pending", 20), c: str(p.c, 120), no: str(p.no, 2000),
});

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Gunakan POST" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ error: "Request tidak valid" }, 400); }

  const store = getStore({ name: "mdt", consistency: "strong" });
  const db = (await store.get("db", { type: "json" })) || { next: 1, rows: [] };

  switch (b.action) {
    case "list": {
      const rows = db.rows.map((r) => ({ ...r, row: r.id })).sort((a, c) => c.id - a.id);
      return json({ rows });
    }
    case "save": {
      const d = b.data || {};
      const o = clean(d);
      if (d.id == null) { o.id = db.next++; db.rows.push(o); }
      else { const k = db.rows.findIndex((r) => r.id == d.id); if (k < 0) return json({ error: "Data tidak ditemukan, muat ulang" }, 404); o.id = db.rows[k].id; db.rows[k] = o; }
      await store.setJSON("db", db);
      return json({ ok: true });
    }
    case "delete": {
      db.rows = db.rows.filter((r) => r.id != b.id);
      await store.setJSON("db", db);
      return json({ ok: true });
    }
    case "import": {
      const rows = Array.isArray(b.rows) ? b.rows : [];
      for (const p of rows) { const o = clean(p); o.id = db.next++; db.rows.push(o); }
      await store.setJSON("db", db);
      return json({ ok: true, n: rows.length });
    }
  }
  return json({ error: "Aksi tidak dikenal" }, 400);
};
