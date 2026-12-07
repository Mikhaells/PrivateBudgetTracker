# Budget Tracker — Dashboard Keuangan Pribadi

Aplikasi web **budget tracker** untuk mencatat pemasukan dan pengeluaran, memantau anggaran per kategori, menganalisis arus kas melalui grafik, dan mengekspor laporan. Data utama disimpan sepenuhnya di **LocalStorage** browser; cadangan ke **Google Drive** bersifat opsional dan menggunakan folder tersembunyi `appDataFolder`.

> **Singkatnya:** tidak perlu backend, tidak wajib login, data tetap berada di perangkat Anda — dengan opsi backup otomatis ke akun Google pribadi.

## Daftar isi

- [Tangkapan layar](#tangkapan-layar)
- [Fitur utama](#fitur-utama)
- [Tech stack](#tech-stack)
- [Arsitektur & struktur project](#arsitektur--struktur-project)
- [Alur data](#alur-data)
- [Detail teknis & implementasi](#detail-teknis--implementasi)
- [Sistem desain](#sistem-desain)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Konfigurasi environment](#konfigurasi-environment)
- [Backup otomatis ke Google Drive](#backup-otomatis-ke-google-drive)
- [Export data](#export-data)
- [Deploy ke GitHub Pages](#deploy-ke-github-pages)
- [Batasan yang diketahui](#batasan-yang-diketahui)
- [Privasi & keamanan](#privasi--keamanan)
- [Pemecahan masalah](#pemecahan-masalah)

---

## Tangkapan layar

### Dashboard utama

Ringkasan saldo, form transaksi, dan visualisasi pengeluaran dalam satu layar.

![Dashboard utama Budget Tracker](docs/screenshots/dashboard-desktop.png)

### Anggaran & riwayat transaksi

Pantau pemakaian anggaran tiap kategori, lalu filter dan kelola riwayat transaksi.

![Anggaran kategori dan riwayat transaksi](docs/screenshots/budget-and-transactions.png)

### Kelola kategori

Tambah kategori baru, pilih ikon & warna, dan atur anggaran bulanan per kategori.

![Dialog kelola kategori](docs/screenshots/category-manager.png)

### Tampilan mobile

Tata letak responsif dengan kartu ringkasan dan grafik yang tetap terbaca di layar sempit.

![Tampilan mobile Budget Tracker](docs/screenshots/dashboard-mobile.png)

---

## Fitur utama

### Pencatatan transaksi

- Toggle **Pemasukan / Pengeluaran** dengan kategori yang menyesuaikan tipe.
- Input jumlah dengan pemformatan ribuan otomatis (`Rp 1.250.000`) dan **kalkulator bawaan** untuk menghitung nilainya langsung di form.
- Pilihan kategori berbasis ikon & warna, tanggal, catatan (maksimal 500 karakter), serta sistem **tag** dengan saran otomatis dari transaksi sebelumnya (maksimal 25 tag, 40 karakter per tag).
- Edit transaksi (form otomatis terisi dan halaman bergulir ke form) dan hapus dengan opsi **Urungkan** melalui toast notifikasi.
- Data contoh (10 transaksi) diisi otomatis saat pertama kali dibuka agar grafik tidak kosong.

### Analisis & visualisasi

- Kartu ringkasan: **Total Pemasukan**, **Total Pengeluaran**, dan **Saldo Bersih** (surplus/defisit) dengan animasi *count-up*.
- Grafik **Chart.js**:
  - *Doughnut* — komposisi pengeluaran per kategori.
  - *Bar* — distribusi pengeluaran per kategori.
  - *Bar* — perbandingan pemasukan vs pengeluaran per bulan.
- Semua ringkasan dan grafik mengikuti **filter aktif**, sehingga analisis bisa difokuskan pada rentang tertentu.

### Anggaran kategori

- Tetapkan **anggaran bulanan** per kategori pengeluaran melalui menu **Kategori**.
- Panel anggaran menampilkan anggaran, terpakai, persentase pemakaian, serta status **Surplus / Minus** dengan indikator warna.
- Total surplus/minus bulan berjalan ditampilkan di bagian atas panel.
- Tombol **Bagikan** mengirim ringkasan bulan berjalan lewat share sheet bawaan (WhatsApp/Telegram); jika tidak tersedia, teks ringkasan disalin ke clipboard.

### Filter & pencarian

- Preset rentang: **7 Hari** (sampai hari ini), **30 Hari** (sampai hari ini), **Bulan Ini** (default saat dibuka, sampai akhir bulan), dan **Semua**. Periode aktif selalu tertulis di kartu ringkasan.
- Filter berdasarkan **tipe**, **kategori**, serta rentang tanggal **Dari–Sampai** (custom).
- Pencarian teks pada **catatan dan tag**, dengan tombol **Bersihkan filter**.
- Riwayat diurutkan dari tanggal terbaru, dengan pagination **25 transaksi per halaman**.

### Ekspor & backup

- **CSV** siap dibuka di Excel/Google Sheets (UTF-8 BOM, tanda kutip escaped, sel berpotensi formula diamankan).
- **PDF** berisi judul laporan, ringkasan pemasukan/pengeluaran/saldo, dan tabel transaksi dengan penomoran halaman otomatis.
- Keduanya mengekspor **data yang sedang terfilter**, bukan seluruh data.
- **Google Drive** opsional: satu file backup JSON di `appDataFolder`, dibuat otomatis dan ditimpa 4 detik setelah perubahan (debounce).

### Pengalaman pengguna

- Responsif penuh: tabel di desktop, kartu transaksi di mobile.
- Animasi halus dengan **Motion**, termasuk *tilt card*, transisi panel, dan entri baris.
- Mendukung `prefers-reduced-motion`, fokus keyboard yang terlihat, dialog dengan *focus trap*, dan `Esc` untuk menutup dialog.
- Notifikasi toast untuk setiap aksi penting, termasuk undo penghapusan dan restore.

---

## Tech stack

Aplikasi ini adalah **SPA murni client-side**: tidak ada backend, database, atau framework UI pihak ketiga. Versi di bawah adalah versi yang terpasang pada lockfile (`npm ls --depth=0`); `package.json` menggunakan rentang caret (`^`), sehingga `npm install` dapat mengambil patch terbaru.

### Core & rendering

| Teknologi | Versi | Peran |
| --- | --- | --- |
| React | 19.2.8 | Library UI; komponen fungsional dan hooks (`useMemo`, `useEffect`, `useRef`) |
| React DOM | 19.2.8 | Mount aplikasi dengan `createRoot` dan `StrictMode` |
| Vite | 8.4.0 | Dev server dengan HMR serta bundler produksi |
| @vitejs/plugin-react | 6.0.5 | Transform JSX dan Fast Refresh |

### Styling & tipografi

| Teknologi | Versi | Peran |
| --- | --- | --- |
| Tailwind CSS | 4.3.3 | Utility-first CSS; token warna didefinisikan di blok `@theme` |
| @tailwindcss/vite | 4.3.3 | Integrasi Tailwind langsung ke pipeline Vite (tanpa konfigurasi PostCSS terpisah) |
| Golos Text + JetBrains Mono | via Google Fonts | Font utama (400/500/600/700) dan font angka/mono (500/700) dengan fallback font sistem |

### Visualisasi & animasi

| Teknologi | Versi | Peran |
| --- | --- | --- |
| Chart.js | 4.5.1 | Mesin grafik doughnut dan bar; modul diregistrasi manual di `chartSetup.js` |
| react-chartjs-2 | 5.3.1 | Wrapper React untuk komponen `Bar` dan `Doughnut` |
| Motion | 13.1.1 | Animasi entri kartu/baris, serta transisi dialog & toast (`motion/react`) |

### Utilitas, tooling & deploy

| Teknologi | Versi | Peran |
| --- | --- | --- |
| jsPDF | 4.2.1 | Pembuatan laporan PDF; diimpor dinamis agar tidak masuk bundle awal |
| gh-pages | 6.3.0 | Publikasi folder `dist/` ke branch `gh-pages` |
| oxlint | 1.77.0 | Linter statis cepat untuk JS/JSX (konfigurasi `.oxlintrc.json`) |
| @types/react, @types/react-dom | 19.2.18, 19.2.4 | Definisi tipe untuk bantuan editor; proyek tetap ditulis dalam JSX, bukan TypeScript |

### Browser API & layanan eksternal

| Teknologi / API | Peran |
| --- | --- |
| Web Storage API | LocalStorage untuk transaksi, kategori, tag, dan metadata koneksi Drive |
| Web Crypto API | `crypto.randomUUID()` sebagai ID transaksi (dengan fallback angka acak) |
| Intl API | Format mata uang IDR, tanggal, dan label bulan `id-ID` tanpa library i18n tambahan |
| Google Identity Services | OAuth token client dimuat lebih awal dari `accounts.google.com/gsi/client` dengan batas tunggu 15 detik |
| Google Drive REST API v3 | Cari, unduh, dan unggah `budget-tracker-backup.json` di `appDataFolder` (scope `drive.appdata`) |
| Fetch API | Request ke Drive dengan timeout 30 detik dan retry sekali saat token kedaluwarsa (HTTP 401) |

> Catatan: seluruh komponen antarmuka (form, tabel, dialog, grafik, kalkulator) dibangun sendiri memakai Tailwind CSS — tidak ada library komponen seperti MUI, shadcn, atau Bootstrap.

---

## Arsitektur & struktur project

Aplikasi ini murni **client-side** (SPA). Tidak ada server atau database: semua state berasal dari LocalStorage dan dikirim ke komponen melalui `App.jsx`.

```text
.
├── public/
│   └── favicon.svg              # Ikon aplikasi (coin + aksen amber)
├── docs/
│   └── screenshots/             # Tangkapan layar untuk dokumentasi
├── test/
│   ├── backup.test.js           # Uji round-trip, validasi, dan hash backup
│   ├── analytics.test.js        # Uji ringkasan, anggaran, dan data bulanan
│   ├── share.test.js            # Uji teks ringkasan untuk dibagikan
│   ├── store.test.js            # Uji normalisasi data LocalStorage
│   ├── transactionForm.test.js  # Uji kategori kosong & jumlah lama pada form
│   ├── export.test.js           # Uji pengaman formula CSV
│   ├── autoSync.test.js         # Uji jadwal retry backup Drive
│   ├── calculator.test.js       # Uji urutan operasi & pembulatan kalkulator
│   ├── syncDecisions.test.js    # Uji deteksi file Drive yang lebih baru
│   └── uploadQueue.test.js      # Uji urutan unggahan Drive
└── src/
    ├── main.jsx                 # Entry point React
    ├── App.jsx                  # State global, filter, aksi CRUD, komposisi UI
    ├── index.css                # Token Tailwind + gaya dasar
    ├── lib/
    │   ├── constants.js         # Kategori bawaan, ikon/warna, batas input, preset filter
    │   ├── store.js             # Muat/simpan LocalStorage, validasi, + data contoh
    │   ├── analytics.js         # Filter aktif + agregasi saldo, kategori, anggaran, per bulan
    │   ├── autoSync.js          # Penjadwalan retry unggahan Drive (murni)
    │   ├── calculator.js        # Evaluasi ekspresi kalkulator
    │   ├── share.js             # Teks ringkasan + share sheet/clipboard
    │   ├── format.js            # Format IDR, tanggal lokal id-ID, slug, parser angka
    │   ├── export.js            # Generator CSV & PDF (jsPDF)
    │   ├── backup.js            # Build/parse payload backup + hash isi
    │   ├── transactionForm.js   # Helper kategori & form awal transaksi
    │   ├── drive.js             # Google Drive API (appDataFolder, OAuth token)
    │   ├── useDriveBackup.js    # Hook: connect, auto-sync, restore, disconnect
    │   ├── driveSync.js         # Deteksi perubahan file Drive sejak sync terakhir
    │   ├── uploadQueue.js       # Antrean agar unggahan Drive berurutan
    │   ├── chartSetup.js        # Registrasi komponen Chart.js
    │   └── ui.js                # Kelas CSS bersama (kartu, input)
    └── components/
        ├── SummaryCards.jsx     # Saldo bersih + total pemasukan/pengeluaran
        ├── TransactionForm.jsx  # Form tambah/edit transaksi + kalkulator
        ├── Calculator.jsx       # Kalkulator kecil untuk input jumlah
        ├── TagInput.jsx         # Input tag dengan saran
        ├── FilterBar.jsx        # Preset, filter, dan pencarian
        ├── TransactionList.jsx  # Tabel desktop / kartu mobile + pagination
        ├── BudgetPanel.jsx      # Progres anggaran bulanan per kategori
        ├── CategoryManager.jsx  # Dialog kelola kategori & anggaran
        ├── Charts.jsx           # Doughnut & dua grafik bar
        ├── ExportDropdown.jsx   # Menu CSV, PDF, dan status Google Drive
        └── ConfirmDialog.jsx    # Konfirmasi reset data
```

### Alur data

```text
LocalStorage ──▶ App.jsx (state) ──▶ filter ──▶ ringkasan + grafik ──▶ CSV / PDF
                     │
                     └──▶ backupData ──▶ useDriveBackup ──▶ appDataFolder (opsional)
```

**Kunci LocalStorage yang digunakan:**

| Kunci | Isi |
| --- | --- |
| `budget-tracker.v1` | Array transaksi |
| `budget-tracker.tags.v1` | Daftar tag yang pernah dipakai |
| `budget-tracker.categories.v1` | Kategori pemasukan/pengeluaran + anggaran |
| `budget-tracker.seeded.v1` | Penanda agar data contoh hanya dibuat sekali |
| `budget-tracker.drive.v1` | Metadata koneksi & sinkronisasi Drive |

Bentuk satu transaksi:

```js
{
  id: 'uuid',
  type: 'expense',          // atau 'income'
  amount: 850000,           // angka, tanpa pemisah ribuan
  category: 'makanan',
  date: '2026-11-30',       // ISO YYYY-MM-DD
  note: 'Belanja bulanan',
  tags: ['kebutuhan'],
  createdAt: 1730000000000, // timestamp, dipakai sebagai tie-breaker urutan
}
```

> **Catatan:** tombol **Reset** menghapus transaksi, tag, snapshot restore lokal, lalu mengembalikan kategori dan anggaran ke daftar bawaan; data contoh tidak dibuat ulang. Jika Drive sedang terhubung atau masih menyimpan file backup, koneksinya diputuskan agar backup di Drive tidak ikut tertimpa data kosong.

---

## Detail teknis & implementasi

- **State & turunan:** `App.jsx` memegang state tunggal untuk transaksi, kategori, tag, filter, dan UI. Ringkasan, data grafik, serta daftar kategori untuk filter dihitung dengan `useMemo` agar tidak dihitung ulang pada setiap render.
- **Penyeragaman data lama:** kategori dari LocalStorage dinormalisasi agar selalu memiliki field `type`; transaksi dengan kategori yang sudah dihapus tetap ditampilkan memakai `id`-nya sebagai label.
- **Lokalisasi:** seluruh angka dan tanggal memakai `Intl.NumberFormat`/`Intl.DateTimeFormat` dengan locale `id-ID`. Nilai input disimpan sebagai angka mentah, sementara tampilan ribuan diformat terpisah dengan posisi kursor yang tetap stabil saat mengetik.
- **Grafik:** hanya modul Chart.js yang dipakai yang diregistrasi (`ArcElement`, `BarElement`, `CategoryScale`, `LinearScale`, `Legend`, `Tooltip`), dengan font dan warna default yang mengikuti token UI.
- **Performa:** `jsPDF` diimpor secara dinamis ketika tombol PDF ditekan, riwayat dibatasi 25 baris per halaman, dan backup Drive di-debounce 4 detik dengan perbandingan hash isi data yang ikut tersimpan di metadata agar tidak mengunggah tanpa perubahan.
- **Ketahanan error:** data LocalStorage divalidasi dan dinormalisasi saat dimuat (termasuk `tags` yang selalu array); tulisan LocalStorage yang gagal memunculkan toast; restore di-rollback jika ada kunci yang gagal disimpan; parser backup melaporkan data yang dilewati atau dipotong. Request Drive dibatasi 30 detik, mencoba ulang sekali bila token kedaluwarsa, membuat ulang file bila dihapus (HTTP 404), dan mengantrekan unggahan agar versi lama tidak menimpa versi baru. Kegagalan auto-sync memunculkan toast dan status "Coba ulang".
- **Aksesibilitas:** label dan atribut `aria-*` pada kontrol, `role="radiogroup"` untuk pilihan kategori, `aria-pressed` pada preset filter, *focus trap* dan tombol `Esc` pada dialog, `aria-live` untuk toast, serta dukungan `prefers-reduced-motion`.
- **Keamanan token:** `drive.js` menyimpan access token di variabel memori (bukan LocalStorage), memberi batas waktu koneksi 2 menit, dan menerjemahkan error OAuth (pop-up diblokir, browser dalam aplikasi, konfigurasi client) menjadi pesan yang mudah dipahami.

---

## Sistem desain

Seluruh UI memakai token yang didefinisikan di `src/index.css` sebagai tema Tailwind CSS 4.

| Token | Hex | Penggunaan |
| --- | --- | --- |
| `cotton` | `#F3EFE6` | Background halaman |
| `card` | `#FCFBF8` | Kartu, panel, menu, dialog |
| `track` | `#EAE4D7` | Input & track sekunder |
| `rule` | `#D9D2C5` | Border/garis pemisah |
| `indigo` | `#1A2744` | Header, aksi utama, fokus |
| `ochre` | `#B87414` | Aksen & status "Pantau" |
| `emerald` | `#166B4B` | Pemasukan/surplus (Hijau) |
| `madder` | `#B43B2C` | Pengeluaran/defisit/hapus (Merah) |
| `ink` | `#1B2230` | Teks utama |
| `muted` | `#59606E` | Teks sekunder & placeholder |

Turunan: `ink-2`, `rule-strong`, `indigo-2`, `indigo-soft`, `ochre-ink`, `ochre-bright`, `emerald-2`, dan `madder-2` (lihat `src/index.css`).

Tipografi memakai **Golos Text** (teks) dan **JetBrains Mono** (angka) dengan fallback sistem. Kontras warna sengaja dibedakan untuk pemasukan (hijau) dan pengeluaran (merah) agar arus uang mudah dipindai.

---

## Menjalankan secara lokal

### Prasyarat

- **Node.js** `^20.19.0` atau `>=22.12.0` (sesuai requirement Vite 8)
- **npm** (telah termasuk bersama Node.js)
- Browser modern dengan dukungan LocalStorage & ES modules

### Instalasi

```bash
npm install
npm run dev      # http://localhost:5173
```

### Script yang tersedia

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan dev server Vite dengan HMR |
| `npm run build` | Membuat build produksi ke folder `dist/` |
| `npm run preview` | Melihat hasil build produksi secara lokal |
| `npm run lint` | Menjalankan oxlint untuk pemeriksaan statis |
| `npm test` | Menjalankan tes Node Test Runner (`node --test`) |
| `npm run deploy` | Jalankan tes + lint, build, lalu publish `dist/` ke branch `gh-pages` |

### Alur kerja pengembangan

```bash
npm run lint     # oxlint — jalankan sebelum commit
npm test         # tes backup, analitik, dan perhitungan anggaran
npm run build    # pastikan build produksi berhasil
npm run preview  # uji hasil build secara lokal
```

Tes otomatis memakai **Node Test Runner** bawaan (`node --test`) tanpa dependensi tambahan. Cakupannya ada di `test/backup.test.js` (round-trip, validasi, batas jumlah, hash no-op, dan rollback restore), `test/analytics.test.js` (ringkasan, anggaran, rentang preset, dan data bulanan), `test/store.test.js` (normalisasi data LocalStorage lama/rusak, deteksi data rusak, dan reset), `test/transactionForm.test.js` (kategori kosong dan jumlah lama), `test/export.test.js` (pengaman formula CSV), `test/autoSync.test.js` (jadwal retry Drive), `test/calculator.test.js` (kalkulator), `test/syncDecisions.test.js` (deteksi perubahan Drive), serta `test/uploadQueue.test.js` (urutan unggahan Drive). Uji manual di browser (desktop + mobile) tetap disarankan untuk alur UI dan OAuth Drive. Aplikasi ditulis dalam JavaScript/JSX; paket `@types/react` hanya dipakai sebagai bantuan intelisense editor.

---

## Konfigurasi environment

Salin `.env.example` menjadi `.env` dan isi Client ID Google jika ingin memakai fitur backup:

```bash
# .env — jangan di-commit (sudah masuk .gitignore)
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
```

Tanpa variabel ini, aplikasi tetap sepenuhnya berfungsi; menu Google Drive hanya akan menampilkan status **belum disiapkan** dan panduan singkat.

> Variabel `VITE_*` dibaca **saat build**. Jadi, setelah mengubah `.env`, jalankan ulang `npm run dev` atau build ulang sebelum deploy.

---

## Backup otomatis ke Google Drive

Menu **Export / Backup** di header terdiri dari dua bagian: ekspor data terfilter (CSV/PDF) dan Google Drive.

Backup memakai scope **`drive.appdata`** dan menyimpan **satu file** bernama `budget-tracker-backup.json` di folder tersembunyi `appDataFolder`.

- Scope `drive.appdata` hanya memberi akses ke folder data aplikasi ini — aplikasi tidak dapat membaca file lain di Drive Anda.
- File tidak muncul di tampilan Drive biasa dan tidak mengotori folder pengguna.
- Pengguna tidak perlu memilih atau membuat file: aplikasi membuatnya sekali, lalu menimpanya otomatis 4 detik setelah data berubah.

### Setup Google Cloud Console

1. Buka [Google Cloud Console](https://console.cloud.google.com/) dan buat project baru.
2. **APIs & Services → Library** → aktifkan **Google Drive API**.
3. **OAuth consent screen** → pilih **External** → isi nama aplikasi & email.
   - Saat masih berstatus **Testing**, tambahkan setiap email yang akan memakai aplikasi sebagai **Test user** (maksimal 100).
   - Mode Testing sudah cukup untuk pemakaian pribadi karena aplikasi hanya memakai access token jangka pendek (±1 jam).
4. **Credentials → Create credentials → OAuth client ID** → pilih tipe **Web application**.
5. Tambahkan origin berikut pada **Authorized JavaScript origins**:
   - `http://localhost:5173`
   - `https://mikhaells.github.io`
6. Salin **Client ID** ke `.env` seperti di atas.
7. Jalankan ulang `npm run dev`, atau `npm run build` + `npm run deploy` untuk produksi.

### Cara kerja

- Klik **Hubungkan Google Drive** → pilih akun → berikan izin. Aplikasi mencari file backup; jika belum ada, file dibuat otomatis.
- Jika Drive sudah memiliki backup, aplikasi menawarkan dua pilihan:
  - **Pulihkan dari Drive** — mengganti data lokal dengan data dari Drive (dapat diurungkan).
  - **Simpan versi ini** — menimpa backup Drive dengan data lokal.
  
  Ini mencegah data lokal menimpa backup secara tidak sengaja.
- Saat halaman dibuka, aplikasi mencoba menyambung ulang secara senyap bila sesi Google masih aktif. Jika gagal, klik **Hubungkan** lagi.
- Tombol **Sinkronkan sekarang** tersedia saat status **Terhubung**; koneksi dapat diputuskan kapan saja dari menu yang sama.

### Batasan

- Access token berlaku ±1 jam dan hanya disimpan di **memori**, bukan LocalStorage.
- Karena aplikasi murni frontend, tidak ada refresh token permanen. Sync "connect sekali selamanya" memerlukan backend (mis. Supabase).
- File backup berisi data keuangan dalam bentuk **plaintext** dan hanya dapat diakses oleh aplikasi ini melalui akun Google masing-masing.

---

## Export data

| Format | Isi | Catatan |
| --- | --- | --- |
| **CSV** | Kolom `Tanggal, Tipe, Kategori, Catatan, Tag, Jumlah` | UTF-8 BOM agar karakter Indonesia terbaca di Excel; nama file `transaksi-YYYY-MM-DD.csv` |
| **PDF** | Judul laporan, tanggal pembuatan, jumlah transaksi, kartu ringkasan pemasukan/pengeluaran/saldo, serta tabel transaksi | Header tabel diulang di setiap halaman, footer bernomor halaman, dan sel panjang dipotong agar tidak menimpa kolom lain; nama file `laporan-keuangan-YYYY-MM-DD.pdf` |

Keduanya memakai hasil filter terakhir. Jadi, untuk laporan bulanan, terapkan preset **Bulan Ini** terlebih dahulu sebelum mengekspor. Tombol ekspor otomatis dinonaktifkan bila tidak ada transaksi yang cocok dengan filter.

---

## Deploy ke GitHub Pages

```bash
npm run build
npm run deploy
```

Langkah:

1. Push repository ke GitHub.
2. `npm run deploy` akan menjalankan tes, lint, build, lalu publish folder `dist/` ke branch `gh-pages` (memerlukan hak push).
3. Di repository → **Settings → Pages**, pilih source **Deploy from a branch** → branch `gh-pages` → **/ (root)**.

Konfigurasi `base: './'` di `vite.config.js` membuat path aset relatif, sehingga aplikasi berjalan baik di `https://<user>.github.io/<repo>/`.

> Pastikan `VITE_GOOGLE_CLIENT_ID` sudah diisi di `.env` **sebelum** `npm run build`/`npm run deploy`, dan origin GitHub Pages sudah terdaftar di Google Cloud Console.

---

## Batasan yang diketahui

- Penyimpanan bergantung pada LocalStorage per browser/profil (umumnya ±5 MB per origin). Menghapus data situs atau pindah perangkat membuat data lokal hilang kecuali ada backup Drive atau ekspor manual.
- Tidak ada autentikasi aplikasi, multi-user, atau sinkronisasi real-time antarperangkat. Konflik versi lokal versus Drive diselesaikan melalui pilihan **Simpan versi ini** atau **Pulihkan dari Drive**; tidak ada penggabungan otomatis agar edit terbaru dan transaksi yang dihapus tidak tertukar.
- Tangkapan layar di `docs/screenshots/` masih tampilan sebelum desain ulang.
- Backup Drive berupa JSON plaintext dan access token OAuth hanya berlaku ±1 jam, sehingga perlu koneksi ulang setelah sesi Google berakhir.
- PDF memakai font bawaan Helvetica dari jsPDF (bukan Golos Text) agar tetap portabel; kolom `Jumlah` pada CSV ditulis sebagai angka mentah tanpa simbol `Rp`.
- Filter tanggal bersifat inklusif di kedua ujung rentang (`from` ≤ tanggal ≤ `to`) dan membandingkan string ISO `YYYY-MM-DD`.
- Tombol **Reset** menghapus transaksi, tag, dan snapshot restore lokal, lalu mengembalikan kategori serta anggaran ke daftar bawaan; koneksi Drive yang masih menyimpan file backup ikut diputuskan.
- Data contoh hanya dibuat sekali (ditandai `budget-tracker.seeded.v1`), sehingga setelah Reset daftar akan tetap kosong sampai transaksi baru ditambahkan atau data dipulihkan.

---

## Privasi & keamanan

- **Data lokal:** seluruh transaksi, kategori, dan tag hanya tersimpan di browser perangkat Anda. Tidak ada telemetri atau server pihak ketiga.
- **Scope OAuth minimal:** Google Drive hanya diminta untuk scope `drive.appdata`; aplikasi tidak dapat melihat file lain di Drive.
- **Token:** access token disimpan di memori dan hilang saat halaman ditutup; state koneksi yang disimpan hanya metadata (file ID, waktu sinkron).
- **Cadangan:** file backup berupa JSON plaintext. Hindari membagikan akun Google yang dipakai untuk backup jika data keuangan bersifat sensitif.
- **Environment:** `.env` dan `.env.*` sudah dikecualikan oleh `.gitignore`, dengan pengecualian `.env.example`.

---

## Pemecahan masalah

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| Menu Google Drive bertuliskan "belum disiapkan" | `VITE_GOOGLE_CLIENT_ID` belum ada saat build | Isi `.env`, lalu restart dev server atau build ulang |
| Muncul `403: origin not allowed` | Origin belum terdaftar di OAuth Client ID | Tambahkan `http://localhost:5173` dan hostname GitHub Pages ke **Authorized JavaScript origins** |
| Tidak bisa menyambung ulang otomatis | Sesi Google berakhir (±1 jam) | Klik **Hubungkan Google Drive** lagi |
| Tombol CSV/PDF abu-abu | Filter tidak menghasilkan transaksi | Longgarkan filter atau tambahkan transaksi baru |
| Grafik kosong | Tidak ada data pengeluaran pada filter aktif | Pilih preset **Semua** atau ubah rentang tanggal |
| Riwayat terasa kosong setelah Reset | Reset sengaja tidak mengembalikan data contoh | Tambah transaksi baru atau pulihkan dari backup Drive |
| Tanggal tampak mundur satu hari | Format tanggal mengikuti timezone lokal | Periksa pengaturan zona waktu perangkat |

---

Dibangun dengan React, Vite, Tailwind CSS, Chart.js, Motion, dan jsPDF — lihat [Tech stack](#tech-stack) untuk daftar versi lengkap.
