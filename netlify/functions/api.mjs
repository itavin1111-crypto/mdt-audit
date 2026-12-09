// Backend + database (Netlify Functions + Netlify Blobs) - tanpa server/DB eksternal
// v6: LOGIN staff (Sergeant ke atas). Tamu (tanpa login) hanya boleh melihat & mencari nama.
//  - password disimpan sebagai hash scrypt (accounts.mjs); sesi = token bertanda tangan HMAC (3 hari)
//  - kunci penandatangan dibuat otomatis & disimpan privat di Netlify Blobs (tidak perlu env var)
//  - semua aksi tulis DITOLAK di server bila tidak login (bukan sekadar disembunyikan di tampilan)
import { getStore } from "@netlify/blobs";
import { scrypt, randomBytes, createHmac, timingSafeEqual } from "node:crypto";
import ACCOUNTS from "./accounts.mjs";

const H = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: H });
const reply = (r) => json(r, r.error ? r.status || 409 : 200);
const NOAUTH = (m = "Login diperlukan") => json({ error: m, code: "auth" }, 401);
const str = (v, n = 500) => String(v ?? "").trim().slice(0, n);
const bool = (v) => !!v && v !== "false";
const FIELDS = new Set(["d", "i", "t", "n", "e", "f", "g", "h", "cr", "j", "s", "c", "no"]);
const WRITE = new Set(["save", "patch", "delete", "restore", "import"]);
const SESSION = 3 * 864e5;
const clean = (p = {}) => ({
  d: str(p.d, 30), i: str(p.i, 30), t: p.t === "MDT" ? "MDT" : "IC", n: str(p.n, 120),
  e: bool(p.e), f: bool(p.f), g: bool(p.g), h: bool(p.h), cr: bool(p.cr), j: bool(p.j),
  s: str(p.s || "Pending", 20), c: str(p.c, 120), no: str(p.no, 2000),
});
const ids = (v) => new Set([].concat(v ?? []).map(Number));
const store = () => getStore({ name: "mdt", consistency: "strong" });
const authStore = () => getStore({ name: "mdt-auth", consistency: "strong" });

// ---------- autentikasi ----------
const hash = (pw, salt) => new Promise((res, rej) => scrypt(String(pw), Buffer.from(salt, "hex"), 32, (e, k) => (e ? rej(e) : res(k.toString("hex")))));
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
let SECRET;
async function secret() {
  if (SECRET) return SECRET;
  const st = authStore();
  let s = await st.get("secret");
  if (!s) { await st.set("secret", randomBytes(32).toString("hex"), { onlyIfNew: true }); s = await st.get("secret"); }
  return (SECRET = s);
}
const find = (u) => {
  u = String(u ?? "").replace(/^#/, "").trim();
  // badge 60015..60024 juga boleh diketik 6015..6024
  return ACCOUNTS.find((a) => a.id === u || (a.id.length === 5 && a.id.startsWith("600") && "60" + a.id.slice(3) === u));
};
const credsAll = async () => (await authStore().get("creds", { type: "json" })) || {};
const curCred = (a, all) => { const o = all[a.id]; return o && o.base === a.h ? o : a; }; // password hasil ganti sendiri; batal otomatis bila akun dibuat ulang
const mac = async (body) => createHmac("sha256", await secret()).update(body).digest("base64url");
const sign = async (p) => { const b = Buffer.from(JSON.stringify(p)).toString("base64url"); return b + "." + (await mac(b)); };
const session = async (a, h, now) => { const exp = now + SESSION; return { tok: await sign({ u: a.id, exp, pv: h.slice(0, 12) }), exp }; };
// null = tamu · false = token tidak valid/kedaluwarsa · objek = staff
async function who(tok) {
  if (!tok) return null;
  const [body, sig] = String(tok).split(".");
  if (!body || !sig || !eq(sig, await mac(body))) return false;
  let p; try { p = JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return false; }
  const a = p.exp > Date.now() && ACCOUNTS.find((x) => x.id === p.u);
  if (!a || curCred(a, await credsAll()).h.slice(0, 12) !== p.pv) return false; // ganti password = sesi lama batal
  return { id: a.id, rank: a.rank, name: a.name, label: `${a.rank} ${a.name}` };
}

// Baca-ubah-tulis dengan ETag: kalau ada orang lain menulis di tengah jalan, ulangi dari awal
async function mutate(fn) {
  const st = store();
  for (let a = 0; a < 10; a++) {
    if (a) await new Promise((r) => setTimeout(r, Math.random() * 60 * a));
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

  if (b.action === "login") {
    const a = find(b.u), st = authStore(), fk = "f-" + (a ? a.id : "x");
    const f = a ? await st.get(fk, { type: "json" }) : null;
    if (f && f.until > now) return json({ error: `Terlalu banyak percobaan gagal. Coba lagi ${Math.ceil((f.until - now) / 60000)} menit lagi.` }, 429);
    const c = a ? curCred(a, await credsAll()) : { salt: "00", h: "0".repeat(64) };
    const ok = eq(await hash(b.p, c.salt), c.h) && !!a;
    if (!ok) {
      if (a) { const n = ((f && f.n) || 0) + 1; await st.setJSON(fk, n >= 5 ? { n: 0, until: now + 10 * 60000 } : { n, until: 0 }); }
      return json({ error: "Nomor badge atau password salah" }, 401);
    }
    if (f) await st.delete(fk);
    return json({ ok: true, id: a.id, rank: a.rank, name: a.name, ...(await session(a, c.h, now)) });
  }

  const user = await who(b.tok);
  if (user === false) return NOAUTH("Sesi berakhir, silakan login ulang");
  if (WRITE.has(b.action) && !user) return NOAUTH();
  const by = user && user.label;

  switch (b.action) {
    case "passwd": {
      if (!user) return NOAUTH();
      const a = ACCOUNTS.find((x) => x.id === user.id), all = await credsAll(), c = curCred(a, all), np = String(b.new ?? "");
      if (!eq(await hash(b.old, c.salt), c.h)) return json({ error: "Password lama salah" }, 400);
      if (np.length < 8) return json({ error: "Password baru minimal 8 karakter" }, 400);
      const salt = randomBytes(16).toString("hex"), h = await hash(np, salt);
      all[a.id] = { salt, h, base: a.h };
      await authStore().setJSON("creds", all);
      return json({ ok: true, ...(await session(a, h, now)) });
    }
    case "list": {
      const db = (await store().get("db", { type: "json" })) || { next: 1, rows: [], v: 0 };
      const v = db.v || 0;
      if (b.v && b.v === v) return json({ same: true, v });
      // tamu: catatan internal & nama pengubah tidak dikirim sama sekali
      return json({ v, rows: user ? db.rows : db.rows.map(({ no, by: _b, ...r }) => r) });
    }
    case "save": {
      const d = b.data || {};
      return reply(await mutate((db) => {
        const o = { ...clean(d), ts: now, by };
        if (d.id == null) { o.id = db.next++; db.rows.push(o); return { id: o.id, ts: now }; }
        const k = db.rows.findIndex((r) => r.id == d.id);
        if (k < 0) return { error: "Data tidak ditemukan, muat ulang", status: 404 };
        o.id = db.rows[k].id; db.rows[k] = o;
        return { id: o.id, ts: now };
      }));
    }
    case "patch": {
      const S = ids(b.ids);
      const set = Object.fromEntries(Object.entries(b.set || {}).filter(([k]) => FIELDS.has(k)));
      return reply(await mutate((db) => {
        let n = 0;
        db.rows = db.rows.map((r) => (S.has(r.id) ? (n++, { ...clean({ ...r, ...set }), id: r.id, ts: now, by }) : r));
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
    case "restore": {
      const L = (Array.isArray(b.rows) ? b.rows : []).slice(0, 2000);
      return reply(await mutate((db) => {
        const have = new Set(db.rows.map((r) => r.id));
        for (const p of L) {
          const id = Number(p.id);
          if (!id || have.has(id)) continue;
          db.rows.push({ ...clean(p), id, ts: now, by });
          db.next = Math.max(db.next, id + 1);
        }
        return {};
      }));
    }
    case "import": {
      const L = (Array.isArray(b.rows) ? b.rows : []).slice(0, 1000);
      return reply(await mutate((db) => {
        for (const p of L) db.rows.push({ ...clean(p), id: db.next++, ts: now, by });
        return { n: L.length };
      }));
    }
  }
  return json({ error: "Aksi tidak dikenal" }, 400);
};
