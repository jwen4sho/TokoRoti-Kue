// ===== FITUR TAMBAHAN SISI ADMIN =====
// Berjalan setelah app.js, admin.js, dan admin-pelanggan.js.

function isiDemo() {
  if (!confirm("Tambahkan 8 pesanan contoh dan beberapa ulasan?")) return;
  const now = Date.now();
  const contoh = [
    { n: "Sinta Ayu", t: "081234500001", m: "Ambil di toko", st: "Selesai", b: "QRIS", bay: "Sudah dibayar", it: [[2, "Plain", 2], [4, "Cokelat", 1]] },
    { n: "Budi Santoso", t: "081234500002", m: "Antar ke alamat", st: "Sedang dikirim", b: "QRIS", bay: "Sudah dibayar", it: [[5, "Utuh", 1], [1, "Madu", 1]], al: "Jl. Melati No. 12, Jakarta" },
    { n: "Rani Kartika", t: "081234500003", m: "Ambil di toko", st: "Diproses", b: "Tunai", bay: "Belum dibayar", it: [[6, "Loyang 20 cm", 1]] },
    { n: "Dimas Pratama", t: "081234500004", m: "Ambil di toko", st: "Selesai", b: "Tunai", bay: "Sudah dibayar", it: [[3, "Cokelat", 6], [2, "Cokelat", 2]] },
    { n: "Lia Permata", t: "081234500005", m: "Antar ke alamat", st: "Diproses", b: "QRIS", bay: "Belum dibayar", it: [[4, "Keju", 2]], al: "Jl. Kenanga 5, Bekasi" },
    { n: "Farhan Akbar", t: "081234500006", m: "Ambil di toko", st: "Siap diambil", b: "Tunai", bay: "Belum dibayar", it: [[1, "Original", 2], [5, "Potong", 3]] },
    { n: "Maya Lestari", t: "081234500007", m: "Ambil di toko", st: "Selesai", b: "QRIS", bay: "Sudah dibayar", it: [[6, "Loyang 24 cm", 1]] },
    { n: "Yoga Nugraha", t: "081234500008", m: "Antar ke alamat", st: "Diterima", b: "Tunai", bay: "Sudah dibayar", it: [[2, "Plain", 4]], al: "Jl. Anggrek 9, Depok" }
  ];
  const jamList = ["08.00–10.00", "10.00–12.00", "14.00–16.00"];

  const baru = contoh.map((c, i) => {
    const waktu = now - (i + 1) * 600000;
    const items = c.it.map(([id, varian, qty]) => ({ id, varian, qty }));
    const total = items.reduce((s, it) => s + hargaItem(it) * it.qty, 0)
      + (c.m === "Antar ke alamat" ? ONGKIR : 0);
    return {
      id: waktu,
      tanggal: new Date(waktu).toLocaleString("id-ID"),
      pelanggan: {
        nama: c.n, telepon: c.t,
        ambil: new Date(now + (i % 3) * 86400000).toLocaleDateString("sv-SE"),
        metode: c.m, alamat: c.al || "", catatan: "", jam: jamList[i % 3]
      },
      pembayaran: c.b, bayar: c.bay, items, kode: "", total, status: c.st
    };
  });

  const ulasDemo = [
    { orderId: baru[0].id, produkId: 2, rating: 5, komentar: "Croissant-nya renyah dan wangi mentega!", nama: "Sinta Ayu" },
    { orderId: baru[3].id, produkId: 3, rating: 4, komentar: "Donatnya empuk, cokelatnya pas.", nama: "Dimas Pratama" },
    { orderId: baru[6].id, produkId: 6, rating: 5, komentar: "Red velvet favorit keluarga kami.", nama: "Maya Lestari" }
  ].map(u => ({ ...u, tanggal: new Date().toLocaleDateString("id-ID") }));

  simpan("riwayatPesanan", [...baru, ...ambil("riwayatPesanan")]);
  simpan("ulasan", [...ulasDemo, ...ambil("ulasan")]);
  renderAdmin();
  showToast("Data demo ditambahkan");
}

function kosongkanData() {
  if (!confirm("Kosongkan semua pesanan dan ulasan?")) return;
  simpan("riwayatPesanan", []);
  simpan("ulasan", []);
  renderAdmin();
  showToast("Data dikosongkan");
}

// Tema terang / gelap
function terapkanTema(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("tema", t);
  $("#tema-btn").text(t === "light" ? "☾ Gelap" : "☀ Terang");
}

$(function () {
  if (!$("#dashboard").length) return;

  $("nav").append(`<button id="tema-btn" class="tombol-kecil ghost-kecil tema-btn"></button>`);
  $(document).on("click", "#tema-btn", () =>
    terapkanTema(localStorage.getItem("tema") === "light" ? "dark" : "light"));
  terapkanTema(localStorage.getItem("tema") || "dark");

  // Badge notifikasi di navigasi
  $("nav").prepend(`<span id="badge-baru" class="badge-baru" title="Pesanan baru">🛎️ <b>0</b></span>`);
  $("#badge-baru").on("click", function () { $(this).hide().find("b").text(0); });

  // Tombol data demo di tab Dashboard
  $("#tab-dashboard").prepend(`
    <div class="aksi-kecil data-demo">
      <button id="isi-demo" class="tombol-kecil">Isi data demo</button>
      <button id="kosongkan-demo" class="tombol-kecil ghost-kecil">Kosongkan data</button>
    </div>`);
  $("#isi-demo").on("click", isiDemo);
  $("#kosongkan-demo").on("click", kosongkanData);

  // Notifikasi pesanan baru (sinkron antar tab karena memakai localStorage)
  let jumlahTerakhir = ambil("riwayatPesanan").length;
  let sigTerakhir = localStorage.getItem("riwayatPesanan");
  setInterval(() => {
    const sig = localStorage.getItem("riwayatPesanan");
    const n = ambil("riwayatPesanan").length;
    if (n > jumlahTerakhir) {
      const badge = $("#badge-baru");
      badge.show().find("b").text(Number(badge.find("b").text()) + (n - jumlahTerakhir));
      showToast("🛎️ Pesanan baru masuk!");
    }
    // Data berubah (pembayaran, refund, status) dari tab lain: dashboard ikut diperbarui
    if (sig !== sigTerakhir && $("#dashboard")[0].style.display !== "none") renderAdmin();
    jumlahTerakhir = n;
    sigTerakhir = sig;
  }, 2000);
});
