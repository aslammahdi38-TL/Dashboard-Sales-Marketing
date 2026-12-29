# Dashboard Sales & Marketing

Dashboard kinerja Sales & Marketing Tigalapan Indonesia: skor KPI, revenue, gross profit, brand, target per toko, CRM, akuisisi pelanggan, campaign, OPEX, action plan, dan laporan (Excel, PDF, CSV).

```
MOKA POS API  →  Google Apps Script  →  Google Spreadsheet (database)
                        ↑↓ login, hak akses, audit trail
              Dashboard di GitHub Pages (repo ini)
```

- **Repo ini** hanya berisi tampilan dan kode. Tidak ada data penjualan, nama pelanggan, angka target, atau kunci API.
- **Spreadsheet** menyimpan semua data: riwayat penjualan, tarikan MOKA harian, lead, pelanggan, biaya, action plan, user, dan log.
- **Apps Script** menarik MOKA tiap 30 menit dari server. Token MOKA disimpan di Script Properties dan tidak pernah dikirim ke browser.

> **Jangan pernah mengunggah `data-awal-sm.json` atau token MOKA ke repo ini.** Repo publik bisa dibaca siapa saja.

## Langkah pemasangan (sekali saja)

1. **Spreadsheet.** Buat Google Sheet kosong, lalu buka *Extensions › Apps Script*.
2. **Kode server.** Tempel isi `apps-script/Code.gs` ke `Code.gs`. Di *Project Settings*, centang *Show "appsscript.json" manifest file in editor*, lalu ganti isinya dengan `apps-script/appsscript.json`. Simpan.
3. **Siapkan database.** Muat ulang spreadsheet, pilih menu *Dashboard S&M › 1. Siapkan database*, lalu setujui izin Google. Catat kode aktivasi yang muncul.
4. **Token MOKA.** Pilih *Dashboard S&M › 2. Simpan token MOKA*, lalu tempel access token. Token diuji ke MOKA dulu sebelum disimpan.
5. **Web App.** Di Apps Script pilih *Deploy › New deployment › Web app*. Execute as: **Me**. Who has access: **Anyone**. Salin URL yang berakhiran `/exec`, lalu tempel ke `API_URL` di `js/config.js`.
6. **GitHub Pages.** *Settings › Pages › Deploy from a branch › main / (root)*.
7. **Admin dan data awal.** Buka dashboard, buat akun admin dengan kode aktivasi, lalu pilih file `data-awal-sm.json`. User lain ditambahkan di *Settings › Hak akses*.

"Anyone" pada langkah 5 berarti alamat server bisa dipanggil dari halaman ini. Data tetap hanya keluar untuk user yang sudah login, sesuai perannya.

## Hak akses

| Peran | Melihat | Mengisi dan mengubah |
|---|---|---|
| Super Admin | Semua menu | Semua, termasuk target, user, dan toko baru |
| Board of Directors | Menu manajemen, kontak pelanggan disamarkan | Tidak ada |
| Sales & Marketing Manager | Semua menu | Lead, pelanggan, CRM, campaign, biaya, action plan, sinkron MOKA, persetujuan biaya |
| Sales Team | Sales, CRM, akuisisi | Lead, pelanggan, CRM |
| Marketing Team | Campaign, OPEX, akuisisi | Campaign, pengajuan biaya |
| CRM Team | CRM, akuisisi | Pelanggan, CRM, lead |

Hak akses diperiksa di server untuk setiap baca dan simpan.

## Cara data MOKA dijaga

- Satu hari disimpan sebagai satu baris. Menarik ulang hari yang sama menimpa barisnya, jadi transaksi tidak bisa dobel.
- Rincian item tiap toko dicocokkan dengan ringkasan penjualan resmi MOKA. Hari lalu yang selisihnya lebih dari Rp100 per toko tidak disimpan, dicatat di log, dan dicoba lagi pada jadwal berikutnya.
- Tiga hari terakhir ditarik ulang sekali sehari untuk menangkap transaksi susulan. Refund yang lebih lama ditarik lewat *Settings › Integrasi MOKA*, maksimal 14 hari sekali jalan.
- Outlet baru di MOKA yang belum dihitung muncul di *Settings › Toko baru*, lalu disambungkan ke targetnya.

## Data CRM

Menu CRM hanya berisi **customer existing**: customer yang tanggal daftarnya di MOKA sebelum bulan yang dilihat. Customer yang baru terdaftar ada di menu Customer Acquisition. Sumbernya dua spreadsheet lain yang hanya dibaca:

- **Data pelanggan MOKA**: tab `Pelanggan`, `Pelanggan_Bulanan`, dan `Pelanggan_Berjalan`. Diperiksa tiap 30 menit; hanya bulan yang berubah yang dibaca ulang.
- **Follow-up tim CRM**: tab yang namanya diawali `DONE FU`, `SLEEPING CUSTOMER`, atau `LIST FU` (yang tidak disembunyikan). 
Alamat keduanya diisi di spreadsheet lewat menu *Dashboard S&M › 3. Sumber data CRM*, tidak pernah di repo ini. Akun Google pemilik server harus punya akses ke keduanya.

Nomor WhatsApp member diambil dari daftar pelanggan MOKA (satu putaran sehari, dicicil) dan dilengkapi sheet tim. Nomor hanya dikirim ke Super Admin, Manager, Sales, dan CRM Team, tidak disimpan di browser, dan tidak ikut di file unduhan. Dashboard hanya membuka chat; pesan selalu dikirim oleh orangnya sendiri.

| Istilah | Arti |
|---|---|
| B2B | Customer member MOKA (kode MK) |
| Aktif | Belanja minimal satu kali di bulan itu |
| Repeat purchase rate | Customer dengan 2 nota atau lebih ÷ customer aktif bulan itu |
| Repeat order | Nota kedua dan seterusnya di bulan itu |
| Pelanggan kembali | B2B yang belanja lagi setelah 3 bulan penuh tanpa belanja, atau pilihan jeda sejumlah hari Sleeping |
| Mengecil | Rata-rata 3 bulan tutup terakhir di bawah 50% rata-rata 6 bulan sebelumnya (minimal Rp1 jt per bulan) |
| Berhenti | Syarat minimal yang sama, 60 hari atau lebih tanpa belanja |
| Toko asal | Toko dengan belanja terbesar dalam 6 bulan sebelum periode |
| Pindah toko | Belanja terbesar di periode ini bukan di toko asal |
| TOP Customer | 100 customer aktif dengan total belanja 12 bulan terbesar |
| Loyal Customer | Belanja 3 bulan berturut-turut, dan bukan TOP |
| Sleeping Customer | 90–179 hari tanpa transaksi |
| Churn Customer | 180 hari atau lebih tanpa transaksi |
| Unrepeat | 31–89 hari tanpa belanja, peringatan awal di Catatan FU |
| Naik, Turun | Berubah 10% atau lebih dari bulan sebelumnya. Bulan berjalan dihitung per hari |
| ID customer | `Cust-0001` dan seterusnya, dari yang paling lama terdaftar lalu yang transaksinya paling banyak. Disimpan di sheet `Data CRM` baris `kode`; nomor yang sudah diberikan tidak berubah |

Semua batas di atas diubah di *Settings › Segmen customer*.

## Action plan, MoM, dan RCA

Isinya ada di sheet `Action Plan`, `MoM`, dan `RCA` pada spreadsheet database, bukan di repo ini. Dibaca Super Admin, Direksi, dan Manager; diubah Super Admin dan Manager.

**MoM** memuat arahan meeting sekaligus isi PICA: masalah, analisa Why, akar masalah, tindakan, PIC, tenggat, dan status. Baris bernomor 1 sampai 1000 berasal dari file Scorecard KPI (sheet `MoM`) lewat tombol *Perbarui dari Excel*: dicocokkan dengan nomornya, dan tidak ada yang dihapus. Baris bernomor `D-` berasal dari luar sheet itu: deck PDCA, input dashboard, atau RCA. Impor Excel tidak menyentuhnya.

**RCA** (Root Cause Analysis) berjalan dalam empat langkah:

1. *Masalah*: dari KPI yang meleset, dari MoM, atau ditulis sendiri. Target, aktual, dan rinciannya dihitung dari data MOKA untuk Revenue, Gross Profit, Marketing OPEX, Porsi MYNO + Grafika, dan Retensi customer.
2. *Penyebab*: fishbone 4M+1E dan 5 Why.
3. *Akar masalah*: bukti, hasil pengecekan, dan prioritas (dampak × kemudahan).
4. *Action plan*: draf koreksi dan pencegahan dipilih dari kata kunci akar masalah, lalu disunting tim. PIC, tenggat, dan ukuran hasil wajib diisi.

Saat diterbitkan, tindakannya masuk ke Action Plan dan ringkasannya ke MoM. Status baris MoM yang berasal dari RCA mengikuti action plan-nya.

## Marketing OPEX per brand dan store

Setiap biaya mencatat brand dan store. Pilihannya: **ALL** untuk kegiatan yang berlaku untuk semua, satu, atau beberapa sekaligus. Di spreadsheet isinya teks biasa, misalnya `ALL` atau `TK Palu, TK Bone`.

- Biaya yang dicatat di dashboard masuk ke sheet `Biaya Marketing`.
- Pengajuan dari sheet proposal S&M tidak mencatat store. Isinya diatur dari menu Marketing OPEX, satu per satu atau banyak sekaligus, dan disimpan di sheet `Alokasi Biaya`. Nilai pengajuannya tidak berubah.
- Biaya untuk beberapa brand atau store dibagi rata. ALL dan yang belum diisi dihitung di barisnya sendiri, jadi jumlah semua baris sama dengan totalnya.

## Data Customer Acquisition

Menu Customer Acquisition membaca spreadsheet Customer Baru tim Sales (hanya dibaca), alamatnya diisi di menu yang sama: *Dashboard S&M › 3. Sumber data CRM*. Tab yang dikenali dari namanya:

- `B2B 2026`, `B2B 2027`, dan seterusnya: jawaban form member. Dibaca tiap 30 menit.
- `Data 2025`: rekap B2B tim yang sudah diperiksa. Bila ada, dipakai lebih dulu untuk bulan-bulan di dalamnya.
- `B2C 2026`, `B2C 2027`, dan seterusnya: customer retail baru. Dibaca ulang saat jumlah barisnya berubah, dan minimal sekali sehari.

Judul kolom dan nama tab jangan diubah. Email, telepon, tanggal lahir, alamat, Instagram, dan foto tidak disimpan. Nama customer tidak dikirim ke peran Marketing.

| Istilah | Arti |
|---|---|
| Customer baru | Terdaftar pada bulan itu dan sudah bertransaksi |
| B2B baru sama sekali | Menjawab "Saya pelanggan baru" di form. Sisanya dulu pernah belanja sebagai retail |
| Revenue customer baru | Belanja di bulan pertama |
| Biaya per customer baru | Biaya WA Blast, Meta Ads, dan KOL ÷ customer baru |

## Memperbarui

| Yang berubah | Caranya |
|---|---|
| Tampilan | Ubah berkas di repo ini. GitHub Pages memperbarui sendiri dalam 1 sampai 2 menit. |
| Kode server | Ubah `Code.gs` di Apps Script, lalu *Deploy › Manage deployments › Edit › New version*. URL tetap sama. |
| Token MOKA | Menu spreadsheet *Simpan token MOKA*. |
| Target total per brand, GP, OPEX, porsi | *Settings › KPI & target* di dashboard. |
| Target per toko | *Settings › Hak akses › Perbarui data awal* dengan file baru. |

## Isi repo

| Berkas | Isi |
|---|---|
| `js/config.js` | Alamat server. Satu-satunya berkas yang perlu diisi. |
| `js/core.js` | Periode, agregasi, target, dan mesin skor KPI |
| `js/views1.js`, `js/views2.js` | Halaman |
| `js/crm2.js` | CRM: ringkasan, perbandingan tahun, catatan FU |
| `js/crm3.js` | CRM: pelanggan kembali, mengecil dan berhenti, antar toko, WhatsApp |
| `js/crm4.js` | CRM: database customer, segmen, retensi |
| `js/mpa.js` | Action plan dan MoM |
| `js/rca.js` | Root Cause Analysis |
| `js/opx.js` | Marketing OPEX per brand dan store |
| `js/akq.js` | Customer Acquisition |
| `js/ui.js`, `css/app.css` | Grafik, tabel, formulir, tampilan |
| `js/app.js` | Menu, formulir, impor, ekspor |
| `js/platform.js` | Login dan sambungan ke server |
| `apps-script/` | Kode server |
