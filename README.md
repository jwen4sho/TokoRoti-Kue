# Bakery Jwen.co

Aplikasi website toko roti dan kue untuk **UAS Pemrograman Web 1**.

- **Nama mahasiswa:** JENITA DWI NURAINI
- **NIM:** 241091700122
- **Tema:** Digital Food Ordering
- **Studi kasus (absen 14):** Toko roti dan kue
- **Deskripsi:** Aplikasi pemesanan roti dan kue untuk menampilkan katalog produk, memilih varian, menentukan jumlah pesanan, dan menghitung total pembayaran.

## Cara menjalankan

1. Unduh atau clone repository ini.
2. Buka `index.html` di browser (Chrome, Edge, atau Firefox).
3. Untuk dipublikasikan, aktifkan **GitHub Pages** di Settings > Pages, lalu pilih branch `main` dan folder `/ (root)`.

Tidak butuh database atau backend. Data disimpan di **LocalStorage** browser.

## Halaman (minimal 3 halaman HTML yang saling terhubung)

| File | Isi |
|---|---|
| `index.html` | Beranda: menu terlaris, paket hemat, dan keunggulan toko |
| `katalog.html` | Katalog produk (grid), pencarian, filter, pengurutan, dan ulasan semua produk |
| `keranjang.html` | Keranjang, kode promo, dan form checkout dengan validasi |
| `riwayat.html` | Riwayat pesanan pelanggan yang sedang login, pesan lagi, dan ulasan |
| `admin.html` | Panel admin: dashboard, proses pesanan, dan data pelanggan (khusus pemilik toko) |

Setiap halaman memakai menu navigasi yang sama dan berpindah antarhalaman lewat tautan biasa.

## Fitur utama

1. **Katalog produk**: grid produk dengan foto, nama, rating, dan komentar terbaru. Pencarian, filter kategori, dan pengurutan harga atau nama.
2. **Detail produk**: foto, harga per varian, rasa, cara pembuatan, rating, dan daftar ulasan.
3. **Keranjang dan promo**: tambah, kurangi, dan hapus item. Kode promo (`JWEN10` dan `HEMAT5K`), ongkir untuk pengantaran, dan total otomatis.
4. **Checkout dengan validasi**: nama minimal 3 karakter, nomor telepon 08 dengan 10–13 digit, tanggal tidak boleh lewat, alamat wajib untuk pengantaran, dan metode bayar wajib dipilih (Tunai atau QRIS).
5. **Login dan sesi pelanggan**: masuk atau daftar dengan nomor telepon. Checkout dan riwayat butuh login. Sesi tersimpan sampai pelanggan keluar.
6. **Ulasan dan rating**: pelanggan yang sudah membeli dan pesanannya selesai bisa memberi bintang dan komentar. Satu pelanggan hanya bisa mengulas satu produk sekali.
7. **Favorit dan paket hemat**: tandai produk favorit, dan paket berisi beberapa produk dengan harga khusus.
8. **Admin**: dashboard grafik, ubah status pesanan (Diproses, Siap, Selesai), catatan internal, cetak struk, data pelanggan, dan unduh CSV.

## Pemenuhan ketentuan soal

| Ketentuan | Lokasi di kode |
|---|---|
| HTML5 dan Semantic HTML | Semua `.html` memakai `header`, `nav`, `main`, `section`, `article`, `aside`, dan `footer` |
| CSS responsif | `style.css`, `extra.css`, dan `admin.css` (media query untuk layar HP) |
| JavaScript: function | `app.js` (`hitungRingkas`, `validasiForm`, `tambahKeranjang`), `extra.js` (`bukaDetail`, `tileHTML`, `bisaUlas`), `auth.js` (`bukaLogin`, `riwayatSaya`) |
| JavaScript: selection | `if`/`else`, operator ternary, dan `switch`-like pada `tampilkan()` di `app.js` |
| JavaScript: looping | `for...of`, `map`, `filter`, `reduce` di `app.js`, `extra.js`, dan `admin.js` |
| JavaScript: object | Data `PRODUK`, `PAKET_DEF`, `PROMO`, dan objek `DETAIL` |
| DOM dan EventListener | `addEventListener` native untuk filter katalog di `app.js` (`document.getElementById` + `addEventListener`) |
| jQuery (minimal satu fitur) | `$()` dipakai di `app.js`, `extra.js`, `auth.js`, dan `admin*.js`, misalnya animasi `fadeIn` pada toast |
| Validasi form | `validasiForm()` di `app.js` (checkout) dan validasi login di `auth.js` |
| LocalStorage | `ambil()` dan `simpan()` di `app.js`, termasuk keranjang, riwayat, favorit, ulasan, dan akun |

## Struktur file

```
index.html        beranda
katalog.html      katalog & ulasan
keranjang.html    keranjang & checkout
riwayat.html      riwayat pelanggan
admin.html        panel admin
style.css         gaya dasar dan responsif
extra.css         gaya tema terang, katalog, detail, dan paket
admin.css         gaya panel admin
app.js            data produk, keranjang, checkout, dan routing halaman
extra.js          detail produk, ulasan, rating, dan tema
auth.js           login/daftar pelanggan dan penjaga checkout
admin.js          login admin, dashboard, dan tabel pesanan
admin-pelanggan.js proses pesanan dan data pelanggan
admin-extra.js    data demo, notifikasi pesanan baru, dan tema admin
```

## Catatan

- Password admin: `jwen123` (ada di `admin.js`, `PASSWORD_ADMIN`). Ini hanya untuk demo.
- Password pelanggan disimpan di LocalStorage tanpa enkripsi. Untuk produksi, login harus dicek di server.
- Nomor WhatsApp toko ada di `app.js` (`NOMOR_WA`). Ganti dengan nomor asli.

## Alur status dan pembayaran

**Status pesanan** mengikuti metode pengambilan:

| Metode | Tahap |
|---|---|
| Antar ke alamat | Diproses → Sedang dikirim → Diterima |
| Ambil di toko | Diproses → Siap diambil → Selesai |

**Pembayaran** hanya dua pilihan:

- **QRIS (simulasi):** setelah checkout muncul QR palsu yang dibuat dari pola acak. Tombol "Simulasikan pembayaran berhasil" mengubah status bayar menjadi **Sudah dibayar**. QR ini tidak memindahkan uang sungguhan.
- **Tunai:** status bayar tetap **Belum dibayar** sampai admin menekan "Tandai lunas" ketika uang diterima.

Admin juga bisa mengubah status pesanan lewat tabel atau modal "Proses", dan melihat status bayar di dashboard.

Data pesanan lama di LocalStorage otomatis dirapikan saat halaman pertama kali dibuka (`migrasiRiwayat()` di `app.js`).

## Ubah pembayaran, pembatalan, dan refund

- **Ubah metode bayar** (Tunai ↔ QRIS): hanya bisa selama pesanan belum dibayar dan belum selesai.
- **Batalkan pesanan**: bisa dilakukan pelanggan atau admin selama pesanan belum selesai.
- **Refund otomatis**: jika pesanan yang sudah dibayar (QRIS atau Tunai) dibatalkan, pelanggan memilih bank atau e-wallet tujuan (daftar `BANK_LIST` di `app.js`), lalu mengisi nomor rekening (8–20 digit) dan nama pemilik rekening.
- **Status refund oleh admin**: Diproses → Berhasil, atau Gagal. Jika gagal, pelanggan diminta mengisi rekening lagi.
- **Omset bersih** = total pesanan yang sudah lunas. Pesanan yang direfund tidak dihitung. Dashboard admin ikut diperbarui otomatis saat pembayaran atau refund berubah.
- Pesanan batal tidak dihitung sebagai pendapatan maupun pesanan yang sedang berjalan.

## Sinkronisasi data admin ↔ pelanggan

- Admin dan pelanggan memakai data yang sama di LocalStorage browser yang sama.
- Saat admin menghapus pesanan (satu, semua, atau per pelanggan), ulasan yang berasal dari pesanan tersebut ikut dihapus lewat `hapusPesananDari()` di `app.js`.
- Halaman pelanggan yang sedang terbuka di tab lain langsung diperbarui lewat event `storage` (`extra.js`), tanpa perlu refresh.
- Sinkronisasi ini hanya berlaku untuk browser yang sama. Data antar perangkat berbeda memerlukan backend.
