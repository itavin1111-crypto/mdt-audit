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

CATATAN VERSI 5
===============
Tanggal    : selalu tampil lengkap dengan tahun (mis. 07 Des 2026). Tanggal teks tanpa tahun ("7 Dec", "08/12")
             diberi tanda ⚠️ dan bisa diperbaiki sekali klik lewat tombol "🛠 Perbaiki tanggal" di kanan atas.
             Import CSV/JSON otomatis mengubah tanggal yang terbaca ke format lengkap.
Input satu : "Simpan & Tambah Lagi" (Ctrl+Enter), tanggal/tipe/checker diingat dari input terakhir (tanggal hanya
             untuk hari yang sama), status otomatis saat kolom dicentang, ID duplikat langsung ditandai.
Input banyak: tombol Hari ini / Kemarin, tombol ✓ (centang semua kolom satu baris), Ctrl+D (salin sel dari atas),
             tempel tanggal tanpa tahun dianggap tahun berjalan.
Pencarian  : kini bisa mencari ID MDT selain nama deputy.

CATATAN VERSI 6 - LOGIN STAFF
=============================
- Halaman awal = login.html. Staff (Sergeant ke atas) masuk dengan NOMOR BADGE + password (lihat file akun-login-staff.csv,
  dibagikan terpisah). Tombol "Lanjut sebagai Tamu" = hanya melihat data & mencari nama deputy (tanpa catatan internal).
- Penegakan di SERVER: tamu tidak bisa tambah/ubah/hapus/import walau memanggil API langsung. Sesi 3 hari.
- Salah password 5x -> akun dikunci 10 menit. Staff bisa ganti password sendiri (tombol 🔑). Setiap perubahan tercatat siapa pengubahnya.
- Menambah/menghapus staff atau lupa password -> jalankan di komputer Anda (butuh Node.js), lalu commit ke GitHub:
    node tools/generate-accounts.mjs                  (akun baru utk badge yg belum punya; akun lain tidak berubah)
    node tools/generate-accounts.mjs --reset 6000     (buat ulang password badge 6000)
  Edit daftar ROSTER di tools/generate-accounts.mjs untuk jabatan yang masih VACANT. Hasil: akun-login-BARU.csv (jangan di-commit).
- JANGAN upload akun-login*.csv ke GitHub. File netlify/functions/accounts.mjs hanya berisi hash, aman di-commit.
