MDT AUDIT TRACKER - PAKET NETLIFY
=================================
Struktur (jangan diubah):
  package.json
  netlify.toml
  public/index.html
  public/style.css
  public/app.js
  netlify/functions/api.mjs   <- backend + database (Netlify Blobs, gratis, bawaan Netlify)
Password: TIDAK ADA sama sekali.

CARA DEPLOY (via GitHub, paling mudah):
1. Daftar github.com -> New repository (mis. "mdt-tracker") -> Create.
2. Klik "uploading an existing file", seret SELURUH ISI folder ini
   (package.json, netlify.toml, folder public, folder netlify), lalu Commit.
3. Daftar app.netlify.com (login dengan GitHub) -> Add new site -> Import an existing project
   -> GitHub -> pilih repo -> Deploy (pengaturan terbaca otomatis dari netlify.toml).
4. Tunggu status "Published", buka link .netlify.app, langsung terbuka tanpa password.
5. Import data lama: download CSV tab ACTIVE_NEW FORMAT, klik "Import CSV" di web.


CATATAN VERSI 4
===============
Fitur baru : pilih banyak baris + ubah status/checker/hapus sekaligus, Undo hapus, filter rentang tanggal,
             filter "Belum: <kolom>", tombol Reset filter, peringatan ID MDT duplikat, Backup/Restore .json,
             kartu "Diinput hari ini", tooltip waktu terakhir diubah, pintasan "/" untuk cari.
Performa   : data ditampilkan seketika dari cache lokal; polling 30 dtk hanya ~20 byte bila tidak ada perubahan;
             klik centang hanya mengirim field yang berubah (bukan seluruh baris); render digabung (1x per frame);
             scroll tak terbatas (append, bukan render ulang); hasil filter/sort di-memo.
Keamanan data: tulis ke database memakai ETag + retry, jadi 2 orang menyimpan bersamaan tidak saling menimpa.
Restore backup: memakai tombol "Import CSV" lalu pilih file .json (baris ditambahkan sebagai data baru).
