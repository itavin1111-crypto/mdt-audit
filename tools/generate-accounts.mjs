// Pembuat akun login staff (Sergeant ke atas). Dijalankan di komputer Anda, BUKAN di Netlify.
//   node tools/generate-accounts.mjs                    -> buat akun utk badge yang belum punya (akun lama tidak berubah)
//   node tools/generate-accounts.mjs --reset 6000,61011 -> buat ulang password akun tertentu (lupa password)
// Hasil : netlify/functions/accounts.mjs (hanya HASH password -> aman di-commit)
//         akun-login-BARU.csv (password asli, HANYA untuk dibagikan lalu dihapus; jangan di-commit)
// Menambah/menghapus orang: ubah daftar ROSTER di bawah (mis. jabatan VACANT terisi), jalankan ulang, commit.
import { scryptSync, randomBytes, randomInt } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// [nomor badge, pangkat, nama, jabatan/unit]
const ROSTER = [
  ["6000", "Sheriff", "Mefi Clayton Atmadja", ""],
  ["6001", "Undersheriff", "Munchauzen Gale Ibrahim", ""],
  ["6002", "Assistant Sheriff", "Han Wycliffe", "Patrol Operations"],
  ["6003", "Assistant Sheriff", "Jackson Beckett", "Administrative Services Operations"],
  ["6004", "Assistant Sheriff", "Akbar Kadabra", "Countywide Operations"],
  ["6005", "Division Chief", "Mikhael Elmoscow", "Professional Standards Division"],
  ["6006", "Division Chief", "Nippie Iker", "Special Operations Division"],
  ["6007", "Division Chief", "Hujan Garcia", "Criminal Investigation Division"],
  ["6008", "Division Chief", "Zeiss Von Bayern", "Patrol Division"],
  ["6009", "Division Chief", "Kurosaki Eiji", "Administrative Services Division"],
  ["6012", "Commander", "Jack Pentachrome", "Patrol"],
  ["6013", "Commander", "Denji K Hoshi", "Criminal Investigation"],
  ["60015", "Captain", "Floy Lamoza", "Internal Affairs Bureau"],
  ["60016", "Captain", "Lucas D Riverra", "Human Resources Bureau"],
  ["60017", "Captain", "Briggs Blackthorn", "Park Ranger Bureau"],
  ["60018", "Captain", "Rio Honda", "Major Crimes Bureau"],
  ["60019", "Captain", "Diyo Santoro", "Operation Safe Streets Bureau"],
  ["60020", "Captain", "Erenville Wyrmblood", "Aero Bureau"],
  ["60021", "Captain", "Gibbson Radwick", "Special Enforcement Bureau"],
  ["60022", "Captain", "Mao Kazuto", "Sheriff's Information Bureau"],
  ["60024", "Captain", "Mark Clifton", "High Speed Response Bureau"],
  ["61001", "Captain", "Vin D Angelo", "Sandy Shores Station Commander"],
  ["62001", "Captain", "Ethan Morries", "Roxwood Station Commander"],
  ["61002", "Lieutenant", "Ryeo Sophia Petrikov", "Watch Commander - Sandy Shores"],
  ["61003", "Lieutenant", "Vineyard Adler", "Lieutenant AB"],
  ["61006", "Lieutenant", "Bido Saputra", "Lieutenant Ranger"],
  ["61007", "Lieutenant", "Noah Velasquez Ambrose", "Lieutenant CID"],
  ["62002", "Lieutenant", "Grace P Jonathan", "Watch Commander - Roxwood"],
  ["62003", "Lieutenant", "Walter Jonathan", "Lieutenant Ranger"],
  ["62004", "Lieutenant", "Tata T Maheswara", "Lieutenant High Speed Response Bureau"],
  ["62005", "Lieutenant", "Carillo Ibanez", "Lieutenant OSS"],
  ["62006", "Lieutenant", "Hailey Gallagher", "Lieutenant SIB"],
  ["62008", "Lieutenant", "Pepeto King Junior", "Lieutenant SEB"],
  ["61011", "Sergeant", "Ben White", "Sandy Shores"],
  ["61012", "Sergeant", "Pebliam Gallagher", "Sandy Shores"],
  ["61013", "Sergeant", "Jonathan Hawkins", "Sandy Shores"],
  ["62011", "Sergeant", "Christopher A Petrikov", "Roxwood"],
  ["62013", "Sergeant", "Jerren Cillian Melvinger", "Roxwood"],
  ["62015", "Sergeant", "Ano Snow", "Roxwood"],
  ["62016", "Sergeant", "William Lewis", "Roxwood - Detective III"],
  ["62017", "Sergeant", "Ncep Surecep", "Roxwood"],
  ["62018", "Sergeant", "Alexander Darmaji Gelassen", "Roxwood"],
  ["62019", "Sergeant", "Gwenivere H Becker", "Roxwood"],
];

const OUT = "netlify/functions/accounts.mjs";
const AB = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // tanpa karakter yang mirip (0/O, 1/l/I)
const pick = (n) => Array.from({ length: n }, () => AB[randomInt(AB.length)]).join("");
const newPw = () => pick(5) + "-" + pick(5);
const hash = (pw, salt) => scryptSync(pw, Buffer.from(salt, "hex"), 32).toString("hex"); // sama dgn backend

let old = [];
try { old = (await import(pathToFileURL(path.resolve(OUT)).href)).default; } catch {}
const oldBy = new Map(old.map((a) => [a.id, a]));
const ri = process.argv.indexOf("--reset");
const reset = new Set(ri > 0 ? String(process.argv[ri + 1] || "").split(",").map((s) => s.replace("#", "").trim()) : []);

const csv = [["Nomor Badge", "Pangkat", "Nama", "Jabatan", "Password"]];
const out = ROSTER.map(([id, rank, name, unit]) => {
  const o = oldBy.get(id);
  if (o && !reset.has(id)) return { id, rank, name, unit, salt: o.salt, h: o.h };
  const pw = newPw(), salt = randomBytes(16).toString("hex");
  csv.push([id, rank, name, unit, pw]);
  return { id, rank, name, unit, salt, h: hash(pw, salt) };
});

fs.writeFileSync(OUT, "// DIBUAT OTOMATIS oleh tools/generate-accounts.mjs - hanya berisi hash password.\nexport default " + JSON.stringify(out, null, 1) + ";\n");
if (csv.length > 1) {
  fs.writeFileSync("akun-login-BARU.csv", "\ufeff" + csv.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n"));
  console.log(`${csv.length - 1} akun baru/direset -> akun-login-BARU.csv`);
} else console.log("Tidak ada akun baru.");
console.log(`Total akun aktif: ${out.length}`);
