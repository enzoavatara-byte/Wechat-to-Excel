# WeChat Import

Mengubah laporan masalah produksi dari grup WeChat (format ①–⑨) menjadi baris di spreadsheet
**Statistical Analysis of Issues Reported from Production**. Google Apps Script + Google Sheets.
Kode di-paste manual ke editor Apps Script (tanpa clasp): **cukup 2 file dari folder [`dist/`](dist/)**.

```
PASTE teks WeChat → PERIKSA (centang, pilih Discipline, cek terjemahan) → IMPOR → lengkapi kolom kosong (tanya mentor)
```

![Layar Periksa](docs/screenshot.png)

*Contoh layar Periksa. Teks Mandarin di gambar berasal dari penerjemah palsu di test, bukan Google Translate.*

---

## 1. Struktur

| File | Isi |
|---|---|
| **`dist/Code.gs`** | **Yang di-paste ke Apps Script.** Semua kode server (Config + Parser + Sheet + Ui) dalam satu file |
| **`dist/Index.html`** | **Yang di-paste ke Apps Script.** UI lengkap (Index + Styles + App) dalam satu file |
| `dist/appsscript.json` | Manifest |
| `src/` | Sumber asli, dipecah per bagian. `dist/` dibuat dari sini dengan `npm run build`. **Jangan edit `dist/` langsung** |
| `src/Config.gs` | **Semua** konfigurasi: sheet per proyek, `DISCIPLINE_MAP`, jenis yang dilewati, kolom, warna, format |
| `src/Translate.gs` | Terjemahan ke format manajer `中文\n(English)` + menu *Terjemahkan sel terpilih* |
| `src/Parser.gs` | Fungsi murni (tanpa `SpreadsheetApp`): `parseReports`, `parseOne`, `parseDateTime`, pemetaan ke kolom |
| `src/Sheet.gs` | `findNextRow`, `writeRecord`, `previewWeChat`, `importWeChat`, pengaman sheet, deteksi duplikat |
| `src/Complete.gs` | Tab **Lengkapi**: isi Root Cause/Solution/Discipline dari web app, langsung diterjemahkan |
| `src/Edit.gs` | **✎ Edit isi sel** di layar Periksa: validasi G/J, terjemahan teks yang diketik, tombol ↻ |
| `src/Template.gs` | Menu **Buat sheet baru**: format sheet manajer + `createIssueSheet` |
| `src/Ui.gs` | `setup` (izin + cek konfigurasi), `onOpen` (menu), `showImportDialog`, `showNewSheetDialog`, `doGet` (web app), `getInitData` |
| `src/Index.html`, `App.html`, `Styles.html` | UI: satu halaman, 3 langkah. Dipakai di dialog menu **dan** web app |
| `src/appsscript.json` | Manifest: timezone `Asia/Shanghai`, runtime V8, izin minimum |
| `test/` | Test Node tanpa Google: parser, penulisan sheet, pembuatan sheet baru (dengan mock) |

---

## 2. Setup pertama kali (±15 menit)

> **Coba dulu di salinan** (File → *Make a copy*), bukan langsung di file manajer.

1. **Convert .xlsx ke Google Sheets.** Upload file ke Google Drive → buka → **File → Save as Google Sheets**.
   Kerjakan di file Google Sheets hasilnya. (File .xlsx yang dibuka langsung masih "Office mode",
   menu Extensions → Apps Script tidak tersedia.)
   *Mulai dari spreadsheet kosong juga bisa:* lewati langkah ini, lalu setelah setup buat sheet lewat
   **WeChat Import → Buat sheet baru** (bagian 3a).
2. Di spreadsheet itu: **Extensions → Apps Script**.
3. Paste **2 file** dari folder [`dist/`](dist/) (di GitHub: buka file → tombol *Copy raw file*):
   - **`Code.gs`** (sudah ada bawaan): hapus semua isinya → paste isi [`dist/Code.gs`](dist/Code.gs).
   - **+ → HTML** → beri nama **`Index`** → hapus isinya → paste isi [`dist/Index.html`](dist/Index.html).

   Jangan campur dengan file dari `src/`: kalau fungsi yang sama ada di dua file, yang terakhir dimuat yang
   dipakai, dan itu membingungkan saat debug.
4. **Project Settings** (ikon gerigi) → centang **Show "appsscript.json" manifest file in editor** →
   kembali ke Editor, ganti isi `appsscript.json` dengan [`dist/appsscript.json`](dist/appsscript.json). Simpan (Ctrl+S).
5. **Run `setup`**: di toolbar editor pilih fungsi **`setup`** → **Run**. Pertama kali Google meminta izin:
   Review permissions → pilih akun → *"Google hasn't verified this app"* → Advanced → Go to … (unsafe) → Allow.
   Izin yang diminta hanya: spreadsheet **ini** saja + menampilkan dialog.
   `setup` **tidak mengubah data**. Yang dilakukan:
   - menyamakan timezone spreadsheet dengan manifest (`Asia/Shanghai`). Tool menulis tanggal/jam sebagai
     nomor seri, jadi hasil impor tidak bergantung timezone; ini supaya konsisten saja;
   - memeriksa: sheet dengan header baris 8, sheet tujuan tiap proyek (`PROJECT_SHEET`), dan apakah
     `DISCIPLINES` cocok dengan dropdown kolom H (kalau tidak cocok, impor akan ditolak Sheets).

   Hasilnya ada di **Execution log** di bawah editor. Baris `✗` = harus dibereskan dulu.
   Aman dijalankan berulang; nanti bisa juga lewat menu **WeChat Import → Cek setup** (hasilnya muncul sebagai pop-up).
6. Reload tab spreadsheet → menu **WeChat Import** muncul di menu bar.
7. *(Opsional)* **Web app**: Deploy → **New deployment** → ⚙ **Web app** →
   Execute as: **Me** · Who has access: **Only myself** → Deploy → salin URL berakhiran `/exec`, bookmark.

### Update otomatis dengan clasp (opsional, sekali setup)
Ganti paste manual dengan satu perintah. Dilakukan di komputer Anda (clasp login memakai akun Google Anda).
1. Pasang [Node.js LTS](https://nodejs.org) dan [Git](https://git-scm.com).
2. `git clone https://github.com/enzoavatara-byte/Wechat-to-Excel.git` → `cd Wechat-to-Excel` → `git checkout feat/wechat-import`.
3. `npm install -g @google/clasp`
4. Buka https://script.google.com/home/usersettings dengan akun pemilik spreadsheet → **Google Apps Script API: On**.
5. `clasp login` → pilih akun yang sama → Allow.
6. Spreadsheet → Extensions → Apps Script → ⚙ Project Settings → salin **Script ID**.
7. Salin `.clasp.json.example` jadi `.clasp.json`, isi `scriptId` (file ini tidak ikut ke Git).
8. `npm run push` → build `dist/` lalu kirim Code.gs, Index, appsscript.json ke proyek Apps Script.

Update berikutnya: `git pull` lalu `npm run push`. Web app (`/exec`) tetap memakai versi deployment lama sampai
Deploy → Manage deployments → pensil → **New version** (URL tidak berubah).

### Update kode
- Paste ulang `dist/Code.gs` dan/atau `dist/Index.html` → Simpan. Menu/dialog langsung memakai kode baru.
- Web app: **Deploy → Manage deployments** → ikon pensil → Version: **New version** → Deploy.
  Jangan "New deployment" (URL-nya berubah).

---

## 3. Cara pakai

Web app dibuka di halaman **Ringkasan** (tema gelap): heatmap issue per hari (20 minggu, ‹ › untuk geser,
klik kotak = filter tanggal), 4 kartu angka (bulan ini, total, rata-rata downtime, kelengkapan), lalu **Riwayat**
per bulan. Titik merah = baris yang belum lengkap: klik → langsung ke kartunya di Lengkapi. Baris lengkap → buka di sheet.
Tombol ✎ kiri atas = Impor, tombol kanan atas (angka merah) = Lengkapi.

1. Di WeChat, copy laporan **beserta nama pengirim & jam kirimnya**, mis.
   ```
   Raihan Farhan
   2026/11/09  9:05
   ①Tingkat saat ini: L1 …
   ```
   Nama itu dicatat sebagai **pelapor** (di Notes K). Boleh beberapa laporan sekaligus; obrolan lain diabaikan.
2. Spreadsheet → **WeChat Import → Import laporan WeChat…** (atau buka URL web app → ✎).
3. Paste → **Proses laporan** (Ctrl+Enter).
4. **Periksa** setiap kartu:
   - Centang = akan ditulis. **Change over default tidak dicentang** (lihat bagian 6).
   - Laporan yang sudah ada di sheet ditandai **"sudah ada: … baris N"** dan tidak dicentang.
   - Discipline bisa dipilih manual; kosong = sel H dibiarkan kosong.
   - Machine, Deskripsi, dan Notes tampil persis seperti yang akan ditulis (中文 lalu (English)), plus teks aslinya.
     Baca baris English-nya: kalau artinya melenceng, terjemahan Mandarinnya juga melenceng.
   - Peringatan menunjukkan field yang gagal terbaca + kolom yang terdampak.
   - **PIC (I)**: klik nama untuk memilih/batal, berapa pun jumlahnya. Daftar nama diambil dari kolom I semua sheet
     issue (paling sering dipakai dulu) + nama di teks yang di-paste; nama baru: ketik di *+ Nama lain* lalu Enter.
   - **Pelapor**: dari header chat. Kalau tidak terbaca (teks di-copy tanpa nama pengirim), pilih dari daftar nama.
   - **✎ Edit isi sel**: semua sel C–K laporan itu bisa diubah sebelum ditulis.
     - C, D, E, F, K: teks berhuruf Mandarin ditulis apa adanya (mis. terjemahan yang Anda perbaiki). Teks tanpa huruf
       Mandarin dianggap Bahasa Indonesia dan diterjemahkan saat impor; klik **↻ Terjemahkan** untuk melihat hasilnya
       sebelum impor. Untuk C, ketik `Proyek - Proses` (mis. `E245 - Press Modul`) supaya hasilnya `E245模组压装` / `(E245 Module Press)`.
     - E/F boleh langsung diisi kalau jawabannya sudah ada (diterjemahkan, teks asli ke catatan sel).
     - G (jam, `20:30`), J (tanggal, `2026/10/20`), PIC & pelapor lewat pemilih nama. Format jam/tanggal dicek; selama ada yang tidak valid,
       tombol Impor terkunci. H tetap lewat dropdown.
     - Catatan sel C/D tetap teks asli laporan (dipakai juga untuk deteksi duplikat). *Batalkan perubahan* mengembalikan hasil parser.
5. **Impor N laporan.**
6. Halaman **Selesai**: link langsung ke tiap baris, dan **Teks chat untuk teknisi** (tombol *Salin*), ringkas
   supaya mau dibaca:
   ```
   🔧 Mohon dilengkapi (1 laporan)
   Isi baris ✏️ lalu kirim balik ya 🙏

   1) DJ2518 - VFLimo7 - cell online Line B
   ❗ conveyor cell online line B stuck
   ⏱ 9 Nov · 7:30 → 9:05 (95 menit)
   👷 PIC: 牧師 imam, Iqbal
   📝 Pelapor: Raihan Farhan
   ✏️ Root cause:
   ✏️ Solusi:
   ```
   Baris ✏️ hanya untuk yang benar-benar kosong (Root cause, Solusi, Kategori/Discipline, PIC, jam selesai).
7. Setelah dapat jawaban: **Lengkapi** di web app (bagian 3c). Ketik dalam Bahasa Indonesia →
   **Simpan & terjemahkan**. Tidak perlu membuka sheet atau memakai menu.
   Alternatif kalau mengetik langsung di sheet: pilih sel-selnya lalu
   **WeChat Import → Terjemahkan sel terpilih (中文 + English)**. Teks asli disimpan di catatan sel.
   Menu ini hanya mengubah kolom **C, D, E, F, K mulai baris 9** di sheet issue. H (dropdown), I (nama PIC),
   angka, header, dan sel ber-dropdown selalu dilewati, jadi aman walau Anda memilih satu baris penuh.

### 3f. Per PIC & kalkulator Running Hour
- **Per PIC**: di Lengkapi dan halaman Selesai ada deretan nama PIC (jumlah laporan masing-masing). Pilih satu
  nama → daftar & teks chat hanya laporan PIC itu, diawali "Halo <nama>, mohon dilengkapi…", siap dikirim pribadi.
- **Reliability calculator** (Ringkasan, bahasa Inggris): pilih periode, sheet/line, mesin, Discipline (default
  Machine), isi *Production days* (kosong = jumlah hari kalender) dan *Hours per day*.
  - Running Hour = days × hours per day
  - Downtime = jumlah menit downtime laporan yang cocok
  - Occurrences (n) = jumlah laporan yang cocok
  - Juga MTTR = Downtime ÷ n, MTBF = (Running Hour − Downtime) ÷ n, Availability = (Running Hour − Downtime) ÷ Running Hour.
    Rumusnya tertulis di layar; **Copy summary** menyalin ringkasan berbahasa Inggris.

### 3e. Daftar PIC & Daftar Mesin (diatur sendiri di spreadsheet)
Menu **WeChat Import → Kelola daftar PIC / Kelola daftar mesin**, atau **⚙ Atur daftar** di layar Periksa/Lengkapi.
Sheet dibuat sekali, langsung berisi nama yang sudah dipakai, lalu tinggal dirapikan. Setelah mengubah sheet,
muat ulang halaman web app.

**Daftar PIC**: `Nama PIC | Nama lain di WeChat (pisahkan koma) | Keterangan`
- Pemilih PIC hanya menampilkan nama di sheet ini, urut seperti di sheet. Hapus baris = nama hilang dari pemilih.
- Kolom B: nama lain orang itu di WeChat (mis. `牧師 imam, imam 學者們` untuk `Imam`). Saat impor otomatis
  diganti ke nama di kolom A, jadi kolom I seragam. Berlaku juga untuk pelapor.
- Nama yang diketik di *+ Nama lain* ikut ditambahkan ke sheet. Sheet dihapus/kosong = kembali otomatis dari kolom I.

**Daftar Mesin**: `中文 | English | Proyek (kosong = semua) | Nama di laporan ③ (pisahkan koma)`
- Machine (C) ditulis **persis** `中文` lalu `(English)` dari daftar, tanpa terjemahan mesin (dan tanpa awalan
  proyek, kecuali Anda menulisnya di daftar). Ini juga memperbaiki terjemahan yang salah seperti "Cell" → 手机.
- ③ laporan dicocokkan ke kolom English atau kolom D (huruf besar/kecil, spasi, strip diabaikan); entri dengan
  Proyek yang cocok didahulukan. Tidak cocok → peringatan, pilih manual di dropdown *Machine (C)* di layar Periksa.
- Pilihan manual **dipelajari**: nama ③ itu ditambahkan ke kolom D, jadi laporan berikutnya cocok otomatis.
- Di Lengkapi, Machine baris lama bisa diganti ke entri daftar; teks asli tetap di catatan sel.
- Saat dibuat, sheet diisi dari semua Machine dua bahasa yang sudah ada (satu baris per nama English). Ini ikut
  membawa terjemahan lama yang salah: hapus / perbaiki sekali di sheet.

### 3d. Menghapus laporan yang salah masuk
Contoh: pelapor meng-upload laporan yang seharusnya tidak dilaporkan, dan sudah terlanjur diimpor.
- **Hapus** ada di halaman Selesai (per baris yang baru ditulis) dan di setiap kartu Lengkapi. Klik dua kali
  (klik pertama: "Yakin? Klik lagi", batal sendiri setelah 4 detik).
- Yang terjadi: barisnya dihapus utuh dari sheet (baris di bawahnya naik, tidak ada lubang). Sebelum dihapus,
  isi baris disalin ke sheet tersembunyi **WeChat_Deleted** (waktu hapus, sheet, baris, B–K, catatan, teks asli).
  Salah hapus? Buka sheet itu (klik kanan tab sheet → *Show sheet* / tampilkan) lalu salin balik.
- **Nomor (No.)**: nomor laporan lain tidak pernah diubah (di sheet asli nomor dipakai sebagai ID dan sudah tidak
  berurutan). Kalau yang dihapus laporan terakhir, nomor siap-pakai di bawahnya dimundurkan, jadi laporan
  berikutnya memakai nomor yang dihapus.
- Kalau chat yang sama di-paste lagi, laporan itu ditandai **"pernah dihapus"** dan tidak dicentang (masih bisa
  dicentang manual).
- Pengaman: kalau isi baris sudah berubah sejak layar dimuat (mis. baris bergeser), tidak ada yang dihapus.

Menghapus **manual** di spreadsheet juga boleh, tapi:
| Cara | Akibat |
|---|---|
| Klik kanan nomor baris → *Delete row* | Aman. Tidak tercatat di WeChat_Deleted, dan kalau chat yang sama di-paste lagi, laporannya tercentang lagi |
| Pilih sel C–K lalu tombol Delete | Baris jadi **lubang** (nomor B & catatan sel tetap). Impor berikutnya mengisi lubang itu: laporan baru masuk di tengah dengan nomor lama. Hindari |

### 3c. Lengkapi dari web app (tanpa menu)
Tombol kanan atas (angka = jumlah baris yang belum lengkap), kartu *Kelengkapan* / titik merah di Ringkasan, tombol
**Lengkapi Root Cause / Solution →** di halaman Selesai, atau menu **WeChat Import → Lengkapi Root Cause / Solution…**.
- Menampilkan semua baris (C atau D terisi) di semua sheet issue yang **E, F, atau H masih kosong**, atau E/F berisi
  teks Bahasa Indonesia yang belum diterjemahkan. Terbaru dulu; bisa difilter per sheet dan per tanggal.
- Tiap kartu menampilkan mulai, selesai, downtime, lini, **pelapor**, status, dan masalahnya; PIC (I) bisa
  diubah lewat pemilih nama (ikut disimpan, tidak diterjemahkan).
- **💬 Teks chat**: teks seperti di halaman Selesai untuk semua kartu di filter saat ini (pilih tanggal = satu shift);
  **💬 Chat** di kartu = satu laporan saja.
- Tiap kartu: Machine & Deskripsi (dengan teks asli), kolom isian Root Cause (E) dan Solution (F), dan pilihan
  Discipline (H) kalau masih kosong. **Simpan & terjemahkan** (atau Ctrl+Enter): teks Indonesia langsung jadi
  `中文\n(English)` di sheet, teks asli di catatan sel. Boleh isi E dulu, F menyusul.
- Teks yang diketik sudah dalam huruf Mandarin ditulis apa adanya (tanpa terjemahan).
- Pengaman: isi berbahasa Mandarin (mis. dari manajer) **tidak pernah ditimpa**; kalau baris itu berubah sejak daftar
  dimuat (mis. ada baris disisipkan), tidak ada yang ditulis dan Anda diminta *Muat ulang*; kalau terjemahan gagal,
  tidak ada yang ditulis.
- Tanggal baris lama manajer yang tersimpan sebagai angka (tampil `46313`) ditampilkan sebagai `2026/10/18`;
  sel tanggal yang tampil `11/1/2026` (format US) dibaca dari nilainya, jadi `2026/11/01` (juga untuk deteksi duplikat).
- E/F berisi `-` atau `-\n(-)` (sengaja tidak ada, mis. masalah operasi) dianggap sudah terisi.

### 3b. Terjemahan
- **Format** sama dengan sheet manajer: Mandarin, lalu baris baru, lalu Inggris dalam kurung.
  - C: `E245精加工` / `(E245 Finishing)`, seperti `E245模组入箱` / `(E245 module installation into enclosure)`.
  - D: terjemahan deskripsi.
  - K: `等级：L1；开始：18:05；影响时长：18分钟；类型：换型；…` / `(Level: L1; Start: 18:05; Downtime: 18 min; Type: Changeover; …)`.
- **Tidak diterjemahkan:** H (harus sama dengan isi dropdown), I (nama orang), G/J (jam/tanggal).
- **Mesin:** Google Translate bawaan Apps Script (gratis, tanpa API key). Indonesia → English → 中文, jadi kedua
  bahasa mengatakan hal yang sama. Semua teks satu impor dikirim sekaligus (±2 panggilan per pratinjau/impor).
- **Istilah tetap** di `TERMS` (Config) tidak lewat mesin: changeover → 换型, Preassy → 预装 (keduanya dari file
  manajer), status operator (Mesin pulih, Selesai penanganan, …). `ZH_FIXES` mengganti 模块 → 模组 seperti di file manajer.
- **Nama proses (③) yang belum ada di `TERMS`** diterjemahkan mesin dan diberi peringatan. Tanyakan nama Mandarin
  resmi stasiun (Finishing, Press Modul, …) ke mentor/manajer **sekali**, masukkan ke `TERMS`, maka C konsisten.
- **Teks asli Indonesia** disimpan sebagai **catatan sel** (segitiga kecil di pojok, muncul saat kursor di atasnya):
  C & D berisi teks aslinya, K berisi field asli + semua peringatan. Deteksi duplikat memakai teks asli ini.
- **Hemat kuota:** teks yang sudah pernah diterjemahkan dalam 6 jam terakhir diambil dari cache (pratinjau lalu impor =
  satu kali terjemahan). Kena batas per menit → otomatis tunggu 2/4/8 detik lalu coba lagi. **Kuota harian habis** →
  otomatis memakai rumus `GOOGLETRANSLATE` di sheet tersembunyi sementara (dihapus lagi setelahnya), yang kuotanya
  terpisah. `setup` menampilkan perkiraan jumlah panggilan hari ini.
- **Kalau terjemahan gagal** (kuota habis, jaringan): tidak ada yang ditulis; layar Periksa menawarkan
  *Coba lagi* atau *Lanjut tanpa terjemahan*. Mematikan permanen: `TRANSLATE = false` di Config.

### 3a. Buat sheet baru (format manajer)
Menu **WeChat Import → Buat sheet baru (format manajer)…**, atau tautan **+ Sheet baru** di sebelah
"Sheet untuk proyek lain". Isi:
- **Nama sheet** (wajib, tidak boleh sama dengan sheet yang sudah ada).
- **Nama proyek**: teks besar di B4. Kosong = sama dengan nama sheet.
- **Kode proyek ②** (opsional), mis. `L7`: laporan dengan `②Nama proyek: L7` (huruf besar/kecil, spasi,
  strip diabaikan) otomatis masuk ke sheet ini. Kode disimpan di sheet itu sendiri (metadata tersembunyi),
  jadi tetap jalan walau sheet di-rename, dan hilang kalau sheet dihapus. Satu kode hanya untuk satu sheet.

Yang dibuat **sama persis dengan "LImo 7 list"** milik manajer (dicek sel per sel terhadap file xlsx):
header bilingual baris 8, Status Overview G1:I5 + rumus `COUNTIF` aslinya, legenda A1:A5, judul B6:G6,
pita abu-abu baris 6–7, warna, font, rata, wrap, garis, lebar kolom, tinggi baris 1–8, freeze baris 8,
gridline tersembunyi, warna tab, nomor 1–14 di B9:B22, rumus `Total tasks` `=COUNT(B9:B204)-3`,
dropdown Discipline H9:H35 (dari I2:I5), dan conditional format N/A/G/Y/R di H9:H35.

Kalau sheet **Revision_History** belum ada, ikut dibuat (judul B6 membaca nomor revisinya) dengan format aslinya,
**hanya header**: riwayat revisi manajer tidak disalin, jadi judulnya "REV 0".

Yang **tidak** bisa sama persis:
- **Zoom 90%** tidak bisa diatur lewat Apps Script (atur manual: View → Zoom).
- **Font 宋体 (SimSun)** diset, tapi tampil sebagai font pengganti di komputer yang tidak punya SimSun.
- **Lebar kolom** dikonversi dari satuan Excel (× 7 px), bisa beda beberapa piksel dari hasil convert Google.
- **Format baris data**: baris terisi di file manajer tidak konsisten (font 10/11, ada yang tebal). Dipakai satu
  format seragam yang paling sering dipakai: SimSun 10 (H & J 11), rata tengah, D/E/K rata kiri, wrap.

---

## 4. Aturan pemetaan

| Kolom | Isi |
|---|---|
| **B** No.序号 (*xùhào*, nomor urut) | Kalau sudah ada nomor, tidak diubah. Kalau kosong: nomor terbesar di atasnya + 1 |
| **C** Machine | `②③中文` / `(② ③ English)`, mis. `E245精加工` / `(E245 Finishing)`. Tanpa terjemahan: `E245 - Finishing` |
| **D** Issue Description | ⑤ → `中文` / `(English)` (multi-baris dipertahankan) |
| **E** Root Cause, **F** Solution | **Selalu kosong**, tanpa warna. Diisi manual, lalu bisa diterjemahkan lewat menu |
| **G** Start Time | Jam dari ④, format `h:mm` (format baru) |
| **H** End Time | Jam dari ⑧, format `h:mm` |
| **I** Downtime (min) | **End Time − Start Time** dalam menit (format baru). Angka ⑨ hanya dipakai kalau Start/End kosong atau Start = End, dengan catatan sel "belum diverifikasi" |
| **J** Discipline | ⑥-1 lewat `DISCIPLINE_MAP` (`Mesin`, `Masalah Mesin` → Machine). Pilihan: Machine, Operation, PE, Product Item, Others, dengan petunjuk singkat di layar. Tidak terpetakan → kosong + peringatan |
| **K** Responsibility | ⑥-2 tanpa `@`, digabung `", "`. Bisa ditambah/dikurangi lewat pemilih nama |
| **L** Pelapor | Nama pengirim chat WeChat (format baru) |
| **M** Date | **Tanggal shift**, tampil `11月1日` (nilainya tetap tanggal lengkap dengan tahun). Kejadian sebelum 08:30 ikut shift malam hari sebelumnya; lihat "Tanggal shift" di bawah |
| **N** Notes | Hanya yang penting: level selain L1, jenis ⑥-1 yang tidak masuk Discipline, status ⑦ yang belum pulih/selesai, selesai beda hari. Sering kosong. Semua field asli + peringatan ada di catatan sel Notes |

**Kolom dikenali dari judul baris 8** (Inggris atau Mandarin, mis. `End Time` / `解决时间`), bukan dari posisinya.
Sheet format lama (B–K, tanpa Start Time / Downtime / Pelapor) tetap jalan: ketiga info itu ditulis di Notes seperti
dulu. Untuk pindah ke format baru: sisipkan kolom `Start Time` di kiri End Time, `Downtime (min)` di kanannya, dan
`Reporter` di kanan Responsibility, dengan judul itu di baris 8. *Cek setup* melaporkan format tiap sheet.

**Tidak ada sel yang diwarnai.** Baris yang ditulis tool latarnya dikembalikan polos (sisa kuning dari versi lama
ikut hilang). Kolom yang masih harus dilengkapi tampil di layar Periksa, layar Selesai, dan teks pertanyaan mentor.

- **Sheet tujuan:** proyek di `PROJECT_SHEET` (E245 → `Geely E245`, E22H → `Geely E22H`, DJ2518 → `Limo list (2)`) atau kode dari *Buat sheet baru*; proyek lain →
  sheet yang dipilih di UI. ② `DJ2518 - VFLimo7` cocok dengan kode `DJ2518VFLimo7`, `DJ2518`, **atau** `VFLimo7`.
- **Baris tujuan:** baris pertama mulai baris 9 yang **C dan D-nya kosong**. Kalau sheet kehabisan baris, baris
  ditambah otomatis; baris di bawah tabel template (setelah baris 35) menyalin format & dropdown H dari baris di atasnya.
- **Jumlah data:** tidak dibatasi tool. Paste besar ditulis bertahap (15 laporan per proses Apps Script).
- **Urutan:** dari jam kejadian (tanggal + jam ④) paling awal. Laporan tanpa ④ yang valid ditaruh paling akhir.
- **Tanggal shift (kolom Date):** shift pagi mulai 08:30 (Shift 1 08:30–17:30, Shift 2 20:30–05:30, overtime
  sampai 20:30 / 08:30). Kejadian jam 00:00–08:29 ditulis dengan tanggal shift malam yang mulai hari sebelumnya
  (kejadian 18/11 06:03 → Date 11月17日), dan sel Date diberi catatan tanggal/jam kalendernya. Batasnya
  `SHIFT_DAY_START_MIN` di Config.
  - Pelapor biasanya menulis tanggal kalender di ④. Kalau ④ dan ⑧ bertentangan tepat satu hari
    (④ 17/11 01:30, ⑧ 18/11 01:45), yang lebih akhir dianggap tanggal kalender, jadi Date tidak mundur dua hari.
  - Kalau ④ dan ⑧ sama-sama sudah ditulis tanggal shift, tool tidak bisa tahu: Date akan mundur satu hari
    terlalu jauh. Cek tanggal di layar Periksa; Date yang diketik di sana ditulis apa adanya.
- **Downtime = End Time − Start Time** (jam saja, tanggal tidak ikut dihitung). Kalau beda dengan ⑨ → peringatan,
  yang dipakai tetap hitungan jam.
  - End lebih kecil dari Start = lewat tengah malam (23:35 → 01:25 = 110 menit).
  - Kecuali hasilnya lebih dari 12 jam (`MAX_OVERNIGHT_MIN`): jamnya dianggap salah ketik, Downtime **dikosongkan** dan
    diberi catatan sel. ⑨ juga tidak dipakai, supaya total tidak rusak.
  - Start = End padahal ⑨ ada angkanya → pakai ⑨, catatan sel "belum diverifikasi (Start = End)".
  - Tanggal ④/⑧ hanya dicek: kalau bertentangan dengan jamnya (mis. 17/11 01:30 → 18/11 01:45 = 1455 menit),
    muncul peringatan "Tanggal ④/⑧ tidak cocok dengan jamnya", tapi Downtime tetap 15 menit.
- Teks di C/D/I yang diawali `=` `+` `-` `@` atau mirip angka diberi awalan `'` (tidak terlihat), supaya
  Sheets tidak membacanya sebagai rumus. Contoh: deskripsi berpoin `- lem habis` tanpa ini jadi `#ERROR!`.

Contoh Notes (K) dan catatan selnya:
```
开始：7:30；影响时长：95分钟；报告人：Raihan Farhan
(Start: 7:30; Downtime: 95 min; Reporter: Raihan Farhan)

[catatan sel K]
Asli (ID): Level: L1 | Jenis: Masalah Mesin | Lini: Machine pulih | Penanganan: selesai di tangani | Pelapor: Raihan Farhan
```
`开始` *kāishǐ* = mulai, `影响时长` *yǐngxiǎng shícháng* = lama dampak (downtime), `报告人` *bàogào rén* = pelapor.
Change over yang tetap diimpor: `开始：18:05；影响时长：18分钟；类型：换型` (`类型` *lèixíng* = jenis, `换型` *huànxíng* = changeover)
karena H-nya kosong. Status "Mesin pulih" / "Selesai penanganan" tidak ditulis di K (normal); "belum selesai" ditulis.

**Pelapor** hanya dibaca dari pola header chat WeChat: baris nama tepat di atas baris jam kirim
(`2026/11/09 9:05` atau `9:05`), tepat sebelum laporan; atau satu baris `Nama 2026/11/09 9:05`. Selain itu kosong
(tidak ditebak), dan bisa dipilih di layar Periksa.

### Ketahanan parser
Parsing dikunci pada **simbol** ①–⑨ dan ⑥-1/⑥-2, ⑦-1/⑦-2, bukan teks labelnya. Tahan terhadap:
spasi tidak konsisten (`2026.10.20/ 21:24`), `:` atau `：`, angka/tanda baca full-width, huruf besar/kecil,
⑨ dengan/tanpa "menit", baris diawali spasi, CRLF, spasi khusus @mention WeChat, beberapa laporan sekaligus,
laporan yang lupa menulis ①, dan `⑥` tanpa `-1/-2`. Jam boleh `18:05` atau `18.05`.

### Jangan mengarang data
Field yang gagal terbaca **dikosongkan**, dan teks aslinya dicatat di catatan sel K (atau di K, tanpa terjemahan). Khususnya:
- Tanggal hanya dibaca kalau **tahun.bulan.tanggal**. `20/10/2026` ditolak (DD/MM vs MM/DD ambigu); `26.10.20` ditolak (tahun 2 digit).
- Field teks tanpa `:` ditolak (label & isi tidak bisa dipisah dengan pasti).
- ⑧ tanpa tanggal → Downtime tetap dihitung dari jam Start → End.
- Laporan tanpa Machine **dan** Deskripsi tidak ditulis (baris itu akan dianggap kosong dan tertimpa impor berikutnya).

---

## 5. Konfigurasi (`src/Config.gs`)

| Nama | Gunanya |
|---|---|
| `PROJECT_SHEET` | Proyek → sheet. Kunci huruf besar tanpa spasi/strip (`'E245'`). Menang atas kode dari menu *Buat sheet baru*, kecuali sheet-nya tidak ada |
| `DISCIPLINE_MAP` | Jenis ⑥-1 → Discipline. **Tambahkan hanya yang sudah pasti** |
| `SKIP_TYPES` | Jenis ⑥-1 yang default tidak dicentang (`'changeover'`) |
| `DISCIPLINES` | Harus sama persis dengan dropdown di sheet (`I2:I5`) |
| `HEADER_CHECK` | Teks awal B8, C8, D8. Sheet lain tidak akan pernah ditulisi |
| `TRANSLATE` | `true` = C, D, K diterjemahkan ke `中文\n(English)`; `false` = Bahasa Indonesia apa adanya |
| `TERMS` | Istilah tetap `[中文, English]` yang tidak lewat mesin. **Tambahkan nama proses (③) di sini** |
| `ZH_FIXES` | Ganti kata hasil mesin dengan istilah file manajer (`模块` → `模组`) |
| `ROW`, `COL`, `FORMAT` | Posisi header/data, nomor kolom, format G/J |

---

## 6. Keputusan yang belum dibuat

1. **"Change over" masuk Discipline apa?** Belum diputuskan → baris di `DISCIPLINE_MAP` masih dikomentari.
   Sesuai instruksi terakhir, change over (mis. pergantian lem) **default tidak diimpor**: tetap tampil di
   layar Periksa tapi tidak dicentang. Kalau dicentang manual, H kosong, kecuali Discipline dipilih.
   Setelah diputuskan: aktifkan baris di `DISCIPLINE_MAP`, dan hapus `'changeover'` dari `SKIP_TYPES` kalau
   memang harus ikut diimpor.
2. **Nama Mandarin resmi untuk proses (③)** seperti Finishing dan Press Modul: belum ada, jadi masih diterjemahkan
   mesin (dan diberi peringatan). Tanyakan ke mentor/manajer lalu isi `TERMS`.

---

## 7. Batasan & risiko (baca sebelum dipakai)

1. **Label dari operator dipercaya apa adanya.** Contoh nyata di data uji: laporan 19:15 berlabel *Change over*,
   isinya *"mesin lem upper pack stuck saat peroses pengeleman"* (mesin macet 12 menit). Laporan itu ikut
   **tidak dicentang**. Selalu baca kartu "default tidak diimpor" sebelum menekan Impor.
2. **Deteksi duplikat** membandingkan Machine + Deskripsi + End Time + Date di sheet (untuk C/D yang
   diterjemahkan: teks asli dari catatan sel). Kalau catatan selnya dihapus atau teksnya diketik ulang manual,
   paste ulang chat yang sama **tidak** terdeteksi sebagai duplikat.
3. **Terjemahan mesin bisa salah**, terutama untuk bahasa lapangan dan typo operator ("peroses pengeleman").
   Manajer membaca Mandarin-nya, jadi cek baris English di layar Periksa sebelum impor. Teks asli selalu ada di
   catatan sel. Kuota Google Translate: ±5.000 panggilan/hari (akun Gmail).
4. **Izin LanguageApp belum terverifikasi di dokumentasi resmi**: `setup` menjalankan satu terjemahan uji dan
   melaporkan `✓`/`✗`, jadi masalah izin ketahuan sebelum impor.
5. **Dropdown H** di file asli hanya ada di `H9:H35`. Mulai baris 36 tidak ada dropdown. Tool tetap menulis
   nilai yang valid, tapi tidak menambah validasi ke sheet manajer.
6. **`LImo 7 list` baris 15–17**: J sudah berisi tanggal tapi C & D kosong → dianggap baris kosong; J akan
   ditimpa tanggal laporan.
7. **Kolom J baris lama** tersimpan sebagai angka berformat *General* (tampil `46313`). Baris dari tool tampil
   `2026/10/20`. Tool tidak mengubah baris lama.
8. **F5 "Total tasks"** = `COUNT(B9:B204)-3` menghitung nomor yang sudah diisi di muka (sekarang 11, padahal
   isinya 9). Itu rumus sheet manajer, bukan dari tool. Sheet dari menu *Buat sheet baru* **sengaja** memakai
   rumus & nomor 1–14 yang sama (keputusan: sama persis), jadi sheet kosong pun menunjukkan 11.
9. **Baris 36 dst.** di sheet manajer maupun sheet buatan menu tidak punya garis & dropdown. Tool tetap menulis
   ke sana, tapi tanpa format.
10. **Web app "Only myself"**: hanya pemilik yang bisa membuka. Kalau orang lain perlu memakainya, mereka butuh
   akses Editor ke spreadsheet + deployment *Execute as: User accessing*, dengan risiko yang sama seperti proyek MTTR.

---

## 8. Troubleshooting

| Gejala | Penyebab paling mungkin | Solusi |
|---|---|---|
| "The data you entered in cell H… violates the data validation rules" saat **Terjemahkan sel terpilih** | Bug versi sebelum `e3b0860`: menu ikut menerjemahkan H (dropdown) | Copy ulang `dist/Code.gs`. Kalau sebagian sel sempat berubah, cek catatan sel "Asli (ID): …" atau pakai Edit → Undo / Version history. Kalau I2:I5 (sumber dropdown) sempat ikut diterjemahkan, kembalikan ke Machine / Operation / Product Item / MES; `setup` akan menandai `✗` kalau masih beda |
| **Data tidak masuk saat sheet sudah banyak isinya** ("coordinates of the range are outside the dimensions of the sheet", atau data muncul di bawah tabel tanpa garis) | Versi lama menulis ke baris di luar jumlah baris sheet, dan baris setelah tabel template (baris 35) tidak berformat | Versi baru menambah baris otomatis dan menyalin format + dropdown H dari baris di atasnya, jadi tabel ikut memanjang. Tidak ada batas jumlah data dari tool |
| **"Exceeded maximum execution time"** saat impor banyak laporan | Satu proses Apps Script maksimal 6 menit | Versi baru menulis bertahap 15 laporan per proses (tombol menampilkan "Menulis 15 / 40…"). Kalau tetap berhenti di tengah, yang sudah tertulis ditampilkan; paste ulang teks yang sama, yang sudah masuk ditandai duplikat |
| **"Service invoked too many times …: translate"** | Kuota Google Translate (LanguageApp). *"in a short time"* = batas per menit; *"for one day"* = kuota harian akun (±5.000 panggilan untuk Gmail) | Versi `2034eef` ke atas: batas per menit dicoba ulang otomatis, kuota harian beralih ke rumus `GOOGLETRANSLATE`. Kalau keduanya gagal: tunggu ±24 jam sejak panggilan pertama hari itu, atau *Lanjut tanpa terjemahan* lalu terjemahkan nanti lewat tab **Lengkapi** / menu. Baris `Panggilan Google Translate hari ini` di `setup` menunjukkan seberapa dekat ke batas |
| **Tidak berubah setelah copy ulang kode** | (1) Web app `/exec` masih memakai versi deployment lama; (2) file lama dari `src/` (Config, Parser, Sheet, Ui, App, Styles) masih ada di proyek dan menimpa `Code.gs`; (3) editor belum disimpan / tab spreadsheet belum di-reload; (4) laporan yang sama di-paste ulang → ditandai duplikat & tidak dicentang, baris lama tidak berubah sendiri | Cek **versi** di kepala halaman (dan baris `Versi kode` di `setup`) = versi di `dist/Code.gs` (`APP_VERSION`). Web app: Deploy → Manage deployments → pensil → **New version**. Hapus semua file selain `Code.gs`, `Index`, `appsscript.json`. Simpan (Ctrl+S), reload tab. Baris lama hasil uji: hapus isi C:K lalu impor ulang |
| Ragu setup sudah benar | – | **WeChat Import → Cek setup** (atau Run `setup`): semua baris harus `✓` |
| Menu **WeChat Import** tidak muncul | Tab belum di-reload setelah paste kode, atau `onOpen` salah ketik | Reload tab spreadsheet; pastikan file `Ui` berisi fungsi `onOpen` |
| "Tidak ada sheet dengan header di baris 8" | Header B8:D8 berubah, atau script dibuat bukan dari spreadsheet ini | Cek B8 = `No.序号`, C8 = `Machine`, D8 = `Issue Description…`; buat script lewat Extensions → Apps Script di spreadsheet yang benar; atau buat sheet lewat **WeChat Import → Buat sheet baru** |
| "Sheet "Geely E245" tidak ditemukan" | Nama sheet berubah | Sesuaikan `PROJECT_SHEET` di `Config.gs` |
| "…violates the data validation rules" di H | `DISCIPLINES` ≠ isi dropdown `I2:I5` | Samakan persis (huruf besar/kecil & spasi) |
| "Tidak ada laporan terdeteksi" | Simbol ①–⑨ hilang (mis. teks hasil OCR/screenshot) | Copy teks asli dari WeChat |
| Tanggal tampil sebagai angka | Format sel J diubah | Format → Number → Custom: `yyyy/mm/dd` |
| "Masih ada impor lain yang berjalan" | Dua impor bersamaan | Tunggu beberapa detik, coba lagi |
| Error lain | – | Editor Apps Script → **Executions** untuk stack trace |

---

## 9. Test

```bash
npm test        # node --test test/*.test.js (Node 18+), tanpa dependency
npm run build   # buat ulang dist/ setelah mengubah src/
```

- `test/parser.test.js`: 5 laporan asli di `test/fixtures/sample.txt` + kasus rusak (field hilang, tanggal
  salah, tanpa `:`, teks tanpa ①–⑨, ⑨ beda, ⑧ < ④, lewat tengah malam, duplikat).
- `test/sheet.test.js`: penulisan dengan mock Sheets yang meniru file manajer (baris tujuan, nomor B,
  tanpa warna, pengaman sheet, duplikat, urutan tulis) dan terjemahan dengan penerjemah palsu (format
  `中文\n(English)`, TERMS, ZH_FIXES, satu panggilan per bahasa, gagal → tidak menulis, menu terjemahkan sel).
- `test/complete.test.js`: tab *Lengkapi* (daftar & urutan termasuk tanggal angka lama, simpan + terjemah E/F
  sekaligus, isi bertahap, teks Mandarin apa adanya, tidak menimpa isi Mandarin, baris berubah, terjemahan gagal,
  Discipline di luar dropdown).
- `test/reporter.test.js`: contoh chat asli `test/fixtures/limo7.txt` (pelapor dari header, beberapa pesan
  berurutan, tidak menebak tanpa header, K ringkas + pelapor, rute `DJ2518 - VFLimo7`, pelapor dipilih manual,
  terbaca lagi di Lengkapi/Ringkasan).
- `test/dashboard.test.js`: data halaman Ringkasan.
- `test/lists.test.js`: Daftar PIC (dibuat dari kolom I, hanya nama di daftar, nama lain di WeChat diganti, tambah
  nama) dan Daftar Mesin (dibuat dari Machine yang ada, cocok ③ tanpa terjemahan, pilihan manual dipelajari,
  ganti Machine di Lengkapi).
- `test/reporter.test.js` juga menguji format baru: Start/Downtime/Pelapor di kolomnya, Notes hanya info penting,
  format lama tetap menulis ke Notes.
- `test/delete.test.js`: hapus baris (laporan terakhir & di tengah, nomor/ID, log WeChat_Deleted, tanda "pernah
  dihapus" saat paste ulang, penolakan tanpa menulis), tanggal dari sel bertanggal asli, E/F berisi `-`.
- `test/edit.test.js`: *✎ Edit isi sel* (teks Mandarin apa adanya, teks Indonesia diterjemahkan termasuk format C,
  E/F saat impor, validasi G/J, C & D kosong ditolak, terjemahan gagal → tidak menulis, tombol ↻).
- `test/capacity.test.js`: data banyak (sheet kehabisan baris, tabel template penuh, paste 120 laporan).
- `test/template.test.js`: menu *Buat sheet baru* (isi & struktur sama dengan file manajer, Revision_History,
  rute kode proyek termasuk rename/hapus sheet, nama/kode dobel ditolak, spreadsheet kosong).
- `test/dist.test.js`: `dist/` harus sama dengan hasil build dari `src/` (gagal kalau lupa `npm run build`),
  dan `dist/Code.gs` harus jalan sendirian.

Hasil yang diharapkan dari fixture:

| ④ | ⑧ | Durasi | ⑥-1 → H | Default |
|---|---|---|---|---|
| 17:20 (`17.20`) | 17:40 | 20 | Change over → kosong + ⚠ | tidak diimpor |
| 18:05 | 18:23 | 18 | Change over → kosong + ⚠ | tidak diimpor |
| 19:15 | 19:27 | 12 | Change over → kosong + ⚠ | tidak diimpor |
| 20:15 | 20:23 | 8 | Mesin → Machine | diimpor |
| 21:24 | 21:40 | 16 | mesin → Machine | diimpor |

Tidak ada selisih ⑨. PIC 18:05 = `iqbal, M Arif Rahman, Muhamad gilang`.

**Tidak** diuji otomatis: perilaku asli Google (izin, validasi dropdown, tampilan dialog). Cek manual sekali
setelah setup: impor fixture ke **salinan** spreadsheet dan bandingkan dengan tabel di atas.

---

## 10. Deviasi dari brief awal (sengaja)

| Brief | Implementasi | Alasan |
|---|---|---|
| `Code.gs` direfaktor | Ditulis baru | `Code.gs` tidak ada di repo mana pun |
| clasp + `src/Dialog.html` | Paste manual; UI web app **dan** dialog menu dari file yang sama | Permintaan terbaru: tanpa koneksi langsung, paste seperti proyek MTTR |
| Ekspektasi 18:05, 19:15, 20:15, **20:30**, 21:24; durasi 18, 12, 8, **13**, 16 | 17:20, 18:05, 19:15, 20:15, 21:24; durasi 20, 18, 12, 8, 16 | Laporan 20:30/13 menit tidak ada di teks yang diberikan. Ekspektasi diturunkan dari data, bukan dikarang |
| Change over ditulis dengan Discipline kosong | Tampil, **default tidak dicentang** | Instruksi terakhir: "changeover seperti pergantian lem tidak perlu dimasukkan". Tetap tampil karena ada yang salah label (19:15) |
| Proyek lain → sheet aktif | Dropdown "Sheet untuk proyek lain" (default: sheet aktif kalau valid) | Web app tidak punya sheet aktif; mencegah data masuk ke `Revision_History` |
| – | Deteksi duplikat | Paste ulang chat yang sama adalah kesalahan yang paling mungkin terjadi |
| – | "Pertanyaan untuk mentor" | Alur kerja nyata: data yang kurang ditanyakan ke mentor |
| – | `test/sheet.test.js` | Penulisan ke sheet adalah bagian yang bisa merusak file manajer |
| E & F + field gagal → kuning `#FFF2CC` | **Tanpa warna** | Permintaan berikutnya: "hapuskan pewarnaan pada bagian yang kosong". Daftar kolom kosong tetap ada di layar & teks mentor |
| Bahasa: tanpa terjemahan | C, D, K `中文\n(English)` + menu terjemahkan sel | Permintaan berikutnya: terjemahkan semuanya sesuai format manajer. Teks asli disimpan di catatan sel |
