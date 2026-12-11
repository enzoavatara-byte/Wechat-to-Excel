/**
 * Semua konfigurasi di satu tempat. Ubah di sini, bukan di file lain.
 * File ini juga dimuat oleh test Node, jadi JANGAN panggil layanan Google di sini.
 */
var APP_NAME = 'WeChat Import';
// Diisi otomatis oleh `npm run build` (dist/). Tampil di UI & setup untuk memastikan kode terbaru yang jalan.
var APP_VERSION = 'dev';

// Struktur sheet manajer: header di baris 8, data mulai baris 9.
var ROW = {
  HEADER: 8,
  DATA_START: 9
};

// Nomor kolom format baru (A = 1), dipakai sheet dari menu "Buat sheet baru".
// Sheet yang sudah ada dibaca dari JUDUL di baris 8 (lihat HEADER_PATTERNS & layout_ di Sheet.gs), jadi format
// lama (B–K, tanpa Start Time / Downtime / Pelapor) tetap jalan: ketiganya lalu ditulis di Notes seperti dulu.
var COL = {
  NO: 2,          // B  No.序号
  MACHINE: 3,     // C  Machine
  DESC: 4,        // D  Issue Description
  ROOT_CAUSE: 5,  // E  Root Cause      -> diisi lewat Lengkapi
  SOLUTION: 6,    // F  Solution        -> diisi lewat Lengkapi
  START_TIME: 7,  // G  Start Time      (baru)
  END_TIME: 8,    // H  End Time
  DOWNTIME: 9,    // I  Downtime, menit (baru)
  DISCIPLINE: 10, // J  Discipline (dropdown)
  PIC: 11,        // K  Responsibility
  REPORTER: 12,   // L  Pelapor         (baru)
  DATE: 13,       // M  Date
  NOTES: 14       // N  Notes
};

// Posisi kolom format lama (manajer): dipakai kalau judul suatu kolom wajib tidak dikenali.
var COL_LEGACY = { NO: 2, MACHINE: 3, DESC: 4, ROOT_CAUSE: 5, SOLUTION: 6, END_TIME: 7, DISCIPLINE: 8, PIC: 9, DATE: 10, NOTES: 11 };

// Judul baris 8 -> kolom (huruf kecil; Inggris di awal judul, atau Mandarin di mana saja).
var HEADER_PATTERNS = {
  NO: /^no\b|序号/,
  MACHINE: /^machine/,
  DESC: /^issue description|问题描述/,
  ROOT_CAUSE: /^root cause|原因分析/,
  SOLUTION: /^solution|解决方案/,
  START_TIME: /^start time|开始时间/,
  END_TIME: /^end time|解决时间/,
  DOWNTIME: /^downtime|停机时间/,
  DISCIPLINE: /^discipline|范围/,
  PIC: /^responsibility|处理人/,
  REPORTER: /^reporter|^pelapor|报告人/,
  DATE: /^date\b|日期/,
  NOTES: /^notes|备注/
};
// Kolom yang boleh tidak ada (format lama): isinya lalu masuk ke Notes.
var OPTIONAL_COLS = ['START_TIME', 'DOWNTIME', 'REPORTER'];

// Sheet dianggap "sheet issue" hanya jika B8, C8, D8 diawali teks ini (huruf besar/kecil diabaikan).
// Pengaman: data tidak akan pernah ditulis ke sheet lain (mis. Revision_History).
var HEADER_CHECK = ['No.', 'Machine', 'Issue Description'];

// Proyek (②) -> nama sheet tujuan. Kunci: huruf besar, tanpa spasi/strip ("e-245" -> "E245").
// Proyek yang tidak ada di sini masuk ke sheet yang dipilih di UI.
var PROJECT_SHEET = {
  'E245': 'Geely E245',      // line Geely memproduksi 2 jenis baterai, masing-masing 1 tab
  'E22H': 'Geely E22H',
  'DJ2518': 'Limo list (2)'   // B4 sheet itu: "DJ2518 – VFLimo7"; juga cocok untuk ② "DJ2518 - VFLimo7"
};

// Isi dropdown kolom Discipline. Harus sama persis dengan daftar di sheet (Status Overview).
var DISCIPLINES = ['Machine', 'Operation', 'PE', 'Product Item', 'Others'];

// Petunjuk singkat di samping pilihan Discipline (layar Periksa & Lengkapi). Ringkasan arti umum;
// samakan dengan mentor/manajer kalau ragu, lalu ubah di sini.
var DISCIPLINE_HINTS = {
  'Machine': 'Mesin/peralatan error atau rusak: robot, sensor, conveyor, nozzle, kabel, alarm mesin. Mis. "Conveyor stuck".',
  'Operation': 'Mesin normal, masalah di jalannya produksi: menunggu pack/material, operator, alur kerja, persiapan. Mis. "No pack, waiting module to box".',
  'PE': 'Process Engineering: parameter, resep, program, atau metode/SOP proses yang tidak tepat. Mis. "Rasio campuran lem salah".',
  'Product Item': 'Masalah di produk/material: cell, modul, pack NG, OCV NG, hasil uji NG karena produknya. Mis. "NG OCV batch G67".',
  'Others': 'Di luar empat di atas: MES/IT/sistem, utilitas (listrik, udara, AC), fasilitas, keselamatan. Mis. "Hasil airtightness tidak masuk MES".'
};

// Jenis masalah (⑥-1) -> Discipline (H).
// Kunci: huruf kecil, tanpa spasi/strip/garis bawah ("Change over" -> "changeover").
// Jenis yang tidak ada di sini: H dikosongkan + peringatan. Tambahkan HANYA yang sudah pasti.
var DISCIPLINE_MAP = {
  'mesin': 'Machine',
  'masalahmesin': 'Machine',   // "Masalah Mesin" (laporan Limo 7)
  'machine': 'Machine',
  'operation': 'Operation',
  'pe': 'PE',
  'productitem': 'Product Item',
  'others': 'Others'
  // 'changeover': '???',  // BELUM DIPUTUSKAN: Change over masuk Discipline apa? (lihat README)
};

// Jenis (⑥-1) yang default TIDAK dicentang saat impor (mis. pergantian lem).
// Tetap tampil di pratinjau supaya laporan yang salah label bisa dicentang manual.
var SKIP_TYPES = ['changeover'];

// Daftar nama PIC yang diatur sendiri di spreadsheet (menu WeChat Import → Kelola daftar PIC).
// Kalau sheet ini ada dan berisi nama: pemilih PIC HANYA menampilkan nama di sheet ini, urut seperti di sheet,
// dan "nama lain di WeChat" (kolom B) otomatis diganti ke nama di kolom A saat impor.
// Kalau sheet ini tidak ada / kosong: nama diambil otomatis dari kolom I semua sheet issue (+ PIC_NAMES).
var PIC_SHEET = 'Daftar PIC';

// Daftar nama mesin / line yang diatur sendiri (menu WeChat Import → Kelola daftar mesin): 中文 | English |
// Proyek | nama di laporan ③. Laporan yang ③-nya cocok memakai teks daftar ini untuk kolom Machine (C) persis
// apa adanya, tanpa terjemahan mesin. Pilihan di layar Periksa dipelajari (ditambahkan ke kolom nama di laporan).
var MACHINE_SHEET = 'Daftar Mesin';

// Nama PIC tim (opsional, hanya dipakai kalau sheet Daftar PIC belum ada).
var PIC_NAMES = [];

// ---------- Terjemahan (Translate.gs) ----------

// true: C, D, K ditulis "中文\n(English)" seperti sheet manajer. false: Bahasa Indonesia apa adanya.
var TRANSLATE = true;

// Istilah tetap: dipakai apa adanya, tidak lewat terjemahan mesin. [中文, English]
// Kunci: huruf kecil, tanpa spasi/strip/titik ("Mesin pulih" -> "mesinpulih").
// Tambahkan nama proses (③) setelah dicek ke mentor/manajer; sampai itu, proses diterjemahkan mesin
// dan diberi peringatan.
var TERMS = {
  'changeover': ['换型', 'Changeover'],          // istilah file manajer: "频繁换型 (Frequent changeovers)"
  'preassy': ['预装', 'Pre-assembly'],           // file manajer: "箱体预装工位 (Enclosure Pre-assembly Station)"
  'mesin': ['设备', 'Machine'],
  'mesinpulih': ['设备已恢复', 'Machine recovered'],
  'mesinpulihkembali': ['设备已恢复', 'Machine recovered'],
  'selesaipenanganan': ['处理完成', 'Handling completed'],
  'sudahpenanganan': ['已处理', 'Handled']
  // 'finishing': ['…', 'Finishing'],
  // 'pressmodul': ['…', 'Module Press'],
};

// Ganti pilihan kata mesin dengan istilah yang dipakai di file manajer.
var ZH_FIXES = [
  ['模块', '模组']  // module: file manajer selalu memakai 模组
];

var FORMAT = {
  END_TIME: 'h:mm',             // juga untuk Start Time
  DATE: 'm"月"d"日"',            // tampil 11月1日; nilainya tetap tanggal lengkap (dengan tahun)
  DOWNTIME: '0'                 // menit
};

/**
 * Downtime = End Time − Start Time (lihat computeDuration_). End lebih kecil dari Start = lewat tengah malam,
 * tapi hanya kalau hasilnya paling lama segini; lebih dari itu dianggap salah ketik (Downtime dikosongkan).
 */
var MAX_OVERNIGHT_MIN = 12 * 60;

/**
 * Date = tanggal SHIFT. Shift pagi mulai 08:30 (jadwal: Shift 1 08:30–17:30, Shift 2 20:30–05:30, overtime
 * sampai 20:30 / 08:30). Kejadian sebelum jam ini ikut shift malam yang mulai HARI SEBELUMNYA.
 */
var SHIFT_DAY_START_MIN = 8 * 60 + 30;

var LOCK_TIMEOUT_MS = 10000;
