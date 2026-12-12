// ===== DATA =====
const PRODUK = [
  { id: 1, nama: "Roti Tawar Gandum", kategori: "Roti", gambar: "Roti_Tawar_Gandum.png", tag: "Sehat",
    deskripsi: "Berserat tinggi, cocok untuk sarapan sehat.",
    varian: [{ nama: "Original", harga: 25000 }, { nama: "Madu", harga: 28000 }] },
  { id: 2, nama: "Croissant Butter", kategori: "Roti", gambar: "Croissant_Butter.png", tag: "Terlaris",
    deskripsi: "Berlapis-lapis dan renyah dengan aroma mentega.",
    varian: [{ nama: "Plain", harga: 18000 }, { nama: "Cokelat", harga: 22000 }] },
  { id: 3, nama: "Donat Gula", kategori: "Roti", gambar: "Donat_Gula.png", tag: "",
    deskripsi: "Empuk dengan taburan gula halus.",
    varian: [{ nama: "Gula", harga: 8000 }, { nama: "Cokelat", harga: 10000 }] },
  { id: 4, nama: "Brownies Kukus", kategori: "Kue", gambar: "Brownies_Kukus.png", tag: "Favorit",
    deskripsi: "Lembut seperti bolu, cokelat pekat tanpa oven.",
    varian: [{ nama: "Cokelat", harga: 45000 }, { nama: "Keju", harga: 50000 }] },
  { id: 5, nama: "Bolu Pandan", kategori: "Kue", gambar: "Bolu_Pandan.png", tag: "",
    deskripsi: "Harum daun pandan asli, dengan taburan keju.",
    varian: [{ nama: "Utuh", harga: 60000 }, { nama: "Potong", harga: 12000 }] },
  { id: 6, nama: "Red Velvet Cake", kategori: "Kue", gambar: "Red_Velvet_Cake.png", tag: "Spesial",
    deskripsi: "Cake merah berlapis krim keju yang lembut.",
    varian: [{ nama: "Loyang 20 cm", harga: 150000 }, { nama: "Loyang 24 cm", harga: 200000 }] }
];

// ===== PAKET BUNDLING =====
// Paket = kumpulan produk dengan harga khusus. Tampil sebagai produk kategori "Paket"
// sehingga bisa masuk keranjang, checkout, riwayat, dan laporan admin.
const PAKET_DEF = [
  { id: 101, nama: "Paket Sarapan", gambar: "Paket_Sarapan.png", tag: "Hemat", harga: 49000,
    isi: [[1, "Original", 1], [2, "Plain", 1], [3, "Gula", 2]] },
  { id: 102, nama: "Paket Pesta Kecil", gambar: "Paket_Pesta_Kecil.png", tag: "Best Deal", harga: 115000,
    isi: [[4, "Cokelat", 1], [5, "Utuh", 1], [3, "Cokelat", 2]] }
];

const hargaNormal = (pid, varian) =>
  PRODUK.find(x => x.id === pid).varian.find(v => v.nama === varian).harga;

const PAKET = PAKET_DEF.map(p => {
  const normal = p.isi.reduce((s, [pid, v, q]) => s + hargaNormal(pid, v) * q, 0);
  const daftar = p.isi.map(([pid, v, q]) => `${q}× ${PRODUK.find(x => x.id === pid).nama} (${v})`).join(", ");
  return {
    id: p.id, nama: p.nama, kategori: "Paket", gambar: p.gambar, tag: p.tag,
    deskripsi: "Isi: " + daftar, normal, bundel: true,
    varian: [{ nama: "Paket", harga: p.harga }], isi: p.isi
  };
});
PRODUK.push(...PAKET);

// ===== STATUS & PEMBAYARAN =====
// Antar ke alamat: Diproses -> Sedang dikirim -> Diterima
// Ambil di toko:   Diproses -> Siap diambil -> Selesai
const TAHAP_AMBIL = ["Diproses", "Siap diambil", "Selesai"];
const TAHAP_ANTAR = ["Diproses", "Sedang dikirim", "Diterima"];
const SEMUA_STATUS = ["Diproses", "Siap diambil", "Sedang dikirim", "Selesai", "Diterima"];
const tahapUntuk = o => o.pelanggan.metode === "Antar ke alamat" ? TAHAP_ANTAR : TAHAP_AMBIL;
const sudahSelesai = o => o.status === tahapUntuk(o)[2];
const sudahBayar = o => o.bayar === "Sudah dibayar";
const dibatalkan = o => o.status === "Dibatalkan";

// Menghapus pesanan beserta ulasan yang berasal darinya.
// Karena pelanggan membaca data yang sama, data di halaman pelanggan ikut hilang.
function hapusPesananDari(daftarId) {
  simpan("riwayatPesanan", ambil("riwayatPesanan").filter(o => !daftarId.includes(o.id)));
  simpan("ulasan", ambil("ulasan").filter(u => !daftarId.includes(u.orderId)));
}

// Daftar bank dan e-wallet tujuan refund
const BANK_LIST = ["BCA", "BRI", "BNI", "Mandiri", "BSI", "CIMB Niaga", "Permata", "Danamon", "BTN", "Jago", "SeaBank",
                   "GoPay", "OVO", "DANA", "ShopeePay", "LinkAja"];

// Membatalkan pesanan. Jika sudah dibayar, otomatis masuk proses refund
// dan pelanggan diminta mengisi nomor rekening serta nama pemilik rekening.
function batalkanPesanan(id) {
  const r = ambil("riwayatPesanan");
  const o = r.find(x => x.id === id);
  if (!o || dibatalkan(o) || sudahSelesai(o)) return null;
  const perluRefund = sudahBayar(o);
  o.status = "Dibatalkan";
  if (perluRefund) {
    o.bayar = "Menunggu refund";
    o.refund = { status: "Menunggu rekening" };
  }
  o.log = [...(o.log || []), { status: "Dibatalkan", waktu: new Date().toLocaleString("id-ID") }];
  simpan("riwayatPesanan", r);
  return o;
}

// Merapikan data lama di LocalStorage ke format status & pembayaran yang baru
function migrasiRiwayat() {
  const r = ambil("riwayatPesanan");
  if (!r.length) return;
  let ubah = false;
  for (const o of r) {
    if (o.pembayaran === "Transfer Bank") { o.pembayaran = "QRIS"; ubah = true; }
    if (o.status === "Siap") { o.status = o.pelanggan.metode === "Antar ke alamat" ? "Sedang dikirim" : "Siap diambil"; ubah = true; }
    if (o.status === "Selesai" && o.pelanggan.metode === "Antar ke alamat") { o.status = "Diterima"; ubah = true; }
    if (!o.bayar) { o.bayar = sudahSelesai(o) ? "Sudah dibayar" : "Belum dibayar"; ubah = true; }
  }
  if (ubah) simpan("riwayatPesanan", r);
}

// Produk yang ditampilkan di beranda (best seller)
const BESTSELLER = [2, 4, 6, 1];

const ONGKIR = 5000; // ongkir flat untuk pengantaran ke rumah
const NOMOR_WA = "6281234567890"; // ganti dengan nomor WhatsApp toko
const PROMO = {
  JWEN10: { tipe: "persen", nilai: 10, label: "Diskon 10%" },
  HEMAT5K: { tipe: "nominal", nilai: 5000, label: "Potongan Rp 5.000" }
};

// ===== HELPER (dipakai juga oleh admin.js) =====
const rupiah = n => "Rp " + n.toLocaleString("id-ID");
const ambil = kunci => JSON.parse(localStorage.getItem(kunci)) || [];
const simpan = (kunci, data) => localStorage.setItem(kunci, JSON.stringify(data));
const cariProduk = id => PRODUK.find(p => p.id === id);
const cariVarian = (produk, nama) => produk.varian.find(v => v.nama === nama) || produk.varian[0];
const hargaItem = item => cariVarian(cariProduk(item.id), item.varian).harga;
const subtotal = keranjang => keranjang.reduce((s, it) => s + hargaItem(it) * it.qty, 0);
const hariIni = () => new Date().toLocaleDateString("sv-SE");
const favorit = () => ambil("favorit");

function showToast(pesan) {
  $("#toast").stop(true, true).text(pesan).fadeIn(200).delay(1800).fadeOut(400);
}

function updateBadge() {
  let n = 0;
  for (const item of ambil("keranjang")) n += item.qty;
  $("#jumlah-keranjang").text(n);
}

function tambahKeranjang(id, varian, qty) {
  const keranjang = ambil("keranjang");
  const ada = keranjang.find(i => i.id === id && i.varian === varian);
  if (ada) ada.qty = Math.min(ada.qty + qty, 50);
  else keranjang.push({ id, varian, qty });
  simpan("keranjang", keranjang);
}

function hitungRingkas(keranjang) {
  const sub = subtotal(keranjang);
  const kode = localStorage.getItem("promoAktif");
  const promo = PROMO[kode];
  const diskon = promo
    ? (promo.tipe === "persen" ? Math.round(sub * promo.nilai / 100) : Math.min(promo.nilai, sub))
    : 0;
  const antar = $("#metode").val() === "Antar ke alamat" && sub > 0 ? ONGKIR : 0;
  return { sub, diskon, antar, total: sub - diskon + antar };
}

// ===== ROUTING (hash) =====
function tampilkan() {
  // Setiap halaman punya data-page sendiri di <body>
  const halaman = document.body.dataset.page;
  if (halaman === "beranda") renderBeranda();
  if (halaman === "katalog") renderKatalog();
  if (halaman === "keranjang") renderKeranjang();
  if (halaman === "riwayat") renderPesananSaya();
  window.scrollTo(0, 0);
}

// ===== KARTU PRODUK =====
function kartuHTML(p) {
  const sudahFav = favorit().includes(p.id);
  const opsi = p.varian.map(v => `<option>${v.nama}</option>`).join("");
  return `
    <article class="card">
      <div class="foto">
        <img src="${p.gambar}" alt="${p.nama}" loading="lazy">
        <span class="kat">${p.kategori}</span>
        ${p.tag ? `<span class="tag">${p.tag}</span>` : ""}
        <button class="fav ${sudahFav ? "aktif" : ""}" data-id="${p.id}" aria-label="Tambah favorit">♥</button>
      </div>
      <div class="isi">
        <h3>${p.nama}</h3>
        <p class="desk">${p.deskripsi}</p>
        <span class="harga">${rupiah(p.varian[0].harga)}</span>${p.bundel ? ` <small class="coret">${rupiah(p.normal)}</small> <span class="hemat">Hemat ${rupiah(p.normal - p.varian[0].harga)}</span>` : ""}
        <label>Varian <select class="varian">${opsi}</select></label>
        <div class="baris">
          <label class="qty-label">Jumlah <input type="number" class="qty" min="1" max="50" value="1"></label>
          <button class="btn-tambah tombol-kecil" data-id="${p.id}">+ Keranjang</button>
        </div>
      </div>
    </article>`;
}

function renderBeranda() {
  if (!$("#favorit-beranda").length) return; // dilewati di halaman admin
  $("#favorit-beranda").html(BESTSELLER.map(id => cariProduk(id)).map(widgetHTML).join(""));
  $("#paket-beranda").html(PAKET.map(widgetHTML).join(""));
}

function renderKatalog() {
  if (!$("#grid-katalog").length) return; // hanya di halaman katalog
  const kat = $("#kategori").val();
  const kata = $("#cari").val().trim().toLowerCase();
  const urut = $("#urut").val();
  const hanyaFav = $("#hanya-fav").is(":checked");
  const fav = favorit();

  let list = PRODUK.filter(p =>
    (kat === "Semua" || p.kategori === kat) &&
    p.nama.toLowerCase().includes(kata) &&
    (!hanyaFav || fav.includes(p.id))
  );
  if (urut === "termurah") list.sort((a, b) => a.varian[0].harga - b.varian[0].harga);
  if (urut === "termahal") list.sort((a, b) => b.varian[0].harga - a.varian[0].harga);
  if (urut === "nama") list.sort((a, b) => a.nama.localeCompare(b.nama));

  $("#grid-katalog").html(list.map(tileHTML).join(""));
  $("#kosong").toggle(list.length === 0);
  $("#jumlah-hasil").text(`${list.length} produk`);
}

// ===== KERANJANG =====
function renderKeranjang() {
  const keranjang = ambil("keranjang");
  const daftar = keranjang.map((it, i) => {
    const p = cariProduk(it.id);
    const harga = hargaItem(it);
    return `
      <div class="item">
        <img src="${p.gambar}" alt="">
        <div class="info">
          <b>${p.nama}</b>
          <small>Varian: ${it.varian}</small>
          <span class="harga-kecil">${rupiah(harga)}</span>
        </div>
        <div class="qty-kontrol">
          <button data-aksi="kurang" data-i="${i}" aria-label="Kurangi">−</button>
          <span>${it.qty}</span>
          <button data-aksi="tambah" data-i="${i}" aria-label="Tambah">+</button>
        </div>
        <div class="sub">${rupiah(harga * it.qty)}</div>
        <button class="hapus" data-aksi="hapus" data-i="${i}" aria-label="Hapus">✕</button>
      </div>`;
  }).join("");

  $("#isi-keranjang").html(daftar || `<p class="kosong">Keranjang masih kosong. <a href="katalog.html">Pilih menu dulu</a></p>`);

  const r = hitungRingkas(keranjang);
  $("#sub").text(rupiah(r.sub));
  $("#diskon-baris").toggle(r.diskon > 0);
  $("#diskon").text("− " + rupiah(r.diskon));
  $("#ongkir").text(r.antar ? rupiah(r.antar) : "Gratis");
  $("#total").text(rupiah(r.total));

  const kode = localStorage.getItem("promoAktif");
  $("#promo-aktif").html(PROMO[kode]
    ? `Kode <b>${kode}</b> aktif (${PROMO[kode].label}). <a href="#" id="hapus-promo">Hapus</a>`
    : "");

  $("#form-pesan").toggle(keranjang.length > 0);
  updateBadge();
}

function validasiForm() {
  const metode = $("#metode").val();
  const aturan = [
    { id: "nama", ok: v => v.trim().length >= 3, pesan: "Nama minimal 3 karakter." },
    { id: "telepon", ok: v => /^08\d{8,11}$/.test(v), pesan: "Awali dengan 08 dan panjang 10–13 digit." },
    { id: "tanggal", ok: v => v !== "" && v >= hariIni(), pesan: "Pilih hari ini atau tanggal setelahnya." },
    { id: "alamat", ok: v => metode === "Ambil di toko" || v.trim().length >= 10, pesan: "Alamat minimal 10 karakter." }
  ];
  let valid = true;
  for (const a of aturan) {
    const benar = a.ok($("#" + a.id).val());
    $("#" + a.id).toggleClass("invalid", !benar);
    $("#err-" + a.id).text(benar ? "" : a.pesan).toggle(!benar);
    if (!benar) valid = false;
  }
  return valid;
}

function ringkasanWA(pesanan) {
  const baris = pesanan.items.map(it => {
    const p = cariProduk(it.id);
    return `- ${p.nama} (${it.varian}) x${it.qty} = ${rupiah(hargaItem(it) * it.qty)}`;
  });
  return [
    `Halo, saya ingin konfirmasi pesanan #${String(pesanan.id).slice(-6)}`,
    `Nama: ${pesanan.pelanggan.nama}`,
    `Tanggal: ${pesanan.pelanggan.ambil} (${pesanan.pelanggan.metode})`,
    ...(pesanan.pelanggan.alamat ? [`Alamat: ${pesanan.pelanggan.alamat}`] : []),
    `Pembayaran: ${pesanan.pembayaran}`,
    "",
    ...baris,
    "",
    `Total: ${rupiah(pesanan.total)}`
  ].join("\n");
}

function tampilkanSukses(pesanan) {
  if (pesanan.pembayaran === "QRIS") return bukaQRIS(pesanan.id); // QRIS palsu (simulasi)
  $("#modal-isi").text(`Pesanan #${String(pesanan.id).slice(-6)} untuk ${pesanan.pelanggan.ambil} sudah kami terima. Total ${rupiah(pesanan.total)}.`);
  $("#wa-link").attr("href", `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(ringkasanWA(pesanan))}`);
  $("#modal").addClass("buka");
}

// ===== PESANAN SAYA (read-only) =====

function renderPesananSaya() {
  const semua = riwayatSaya();
  if (semua.length === 0) {
    $("#daftar-riwayat").html(`<p class="kosong">Belum ada pesanan. <a href="katalog.html">Mulai pesan dari katalog</a>.</p>`);
    return;
  }
  $("#daftar-riwayat").html(semua.map(o => {
    const items = o.items.map(it => `<li>${cariProduk(it.id).nama} (${it.varian}) x${it.qty}</li>`).join("");
    const tahap = tahapUntuk(o);
    const langkah = tahap.indexOf(o.status);
    const progres = tahap.map((s, i) =>
      `<span class="langkah ${i <= langkah ? "lewat" : ""}">${s}</span>`).join("");
    return `
      <article class="box pesanan" data-status="${o.status}">
        <div class="pesanan-head">
          <h3>Pesanan #${String(o.id).slice(-6)}</h3>
          <small>${o.tanggal}</small>
        </div>
        <p class="meta">${o.pelanggan.nama} · ${o.pelanggan.metode} · Ambil: ${o.pelanggan.ambil}</p>
        ${o.pelanggan.alamat ? `<p class="meta">Alamat: ${o.pelanggan.alamat}</p>` : ""}
        <ul>${items}</ul>
        ${dibatalkan(o) ? `<p class="segmen">Dibatalkan</p>` : `<div class="progres">${progres}</div>`}
        <p class="total-kecil">Total: <b>${rupiah(o.total)}</b> · ${o.pembayaran} · <span class="segmen ${sudahBayar(o) ? "setia" : ""}">${o.bayar}</span></p>
      </article>`;
  }).join(""));
}

// ===== INISIALISASI SISI PENGGUNA =====
$(function () {
  migrasiRiwayat();
  updateBadge();
  tampilkan();

  $(document).on("change", ".varian", function () {
    const id = Number($(this).closest(".card").find(".btn-tambah").attr("data-id"));
    $(this).closest(".card").find(".harga").text(rupiah(cariVarian(cariProduk(id), this.value).harga));
  });

  $(document).on("click", ".btn-tambah", function () {
    const card = $(this).closest(".card");
    const id = Number($(this).attr("data-id"));
    const varian = card.find(".varian").val();
    const qty = parseInt(card.find(".qty").val(), 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) return showToast("Jumlah harus antara 1 sampai 50.");
    tambahKeranjang(id, varian, qty);
    showToast(`${cariProduk(id).nama} (${varian}) x${qty} ditambahkan`);
    updateBadge();
  });

  $(document).on("click", ".fav", function () {
    const id = Number($(this).attr("data-id"));
    let f = favorit();
    f = f.includes(id) ? f.filter(x => x !== id) : [...f, id];
    simpan("favorit", f);
    $(this).toggleClass("aktif", f.includes(id));
    showToast(f.includes(id) ? "Ditambahkan ke favorit ♥" : "Dihapus dari favorit");
    if ($("#hanya-fav").is(":checked")) renderKatalog();
  });

  // DOM + EventListener native untuk filter katalog
  ["cari", "kategori", "urut", "hanya-fav"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", renderKatalog);
    el.addEventListener("change", renderKatalog);
  });

  $("#isi-keranjang").on("click", "button[data-aksi]", function () {
    const k = ambil("keranjang");
    const i = Number($(this).attr("data-i"));
    const aksi = $(this).attr("data-aksi");
    if (aksi === "tambah") k[i].qty = Math.min(k[i].qty + 1, 50);
    if (aksi === "kurang") k[i].qty--;
    if (aksi === "hapus" || k[i].qty < 1) k.splice(i, 1);
    simpan("keranjang", k);
    renderKeranjang();
  });

  $("#btn-promo").on("click", () => {
    const kode = $("#kode-promo").val().trim().toUpperCase();
    if (!PROMO[kode]) return showToast("Kode promo tidak valid.");
    localStorage.setItem("promoAktif", kode);
    $("#kode-promo").val("");
    showToast(`${PROMO[kode].label} diterapkan`);
    renderKeranjang();
  });
  $(document).on("click", "#hapus-promo", e => {
    e.preventDefault();
    localStorage.removeItem("promoAktif");
    renderKeranjang();
  });

  $("#metode").on("change", function () {
    $("#grup-alamat").toggle(this.value !== "Ambil di toko");
    renderKeranjang();
  }).trigger("change");

  $("#form-pesan").on("submit", function (e) {
    e.preventDefault();
    const keranjang = ambil("keranjang");
    if (keranjang.length === 0) return showToast("Keranjang masih kosong.");
    if (!$("input[name=bayar]:checked").length) return showToast("Pilih metode pembayaran.");
    if (!validasiForm()) return showToast("Periksa kembali data pemesan.");

    const r = hitungRingkas(keranjang);
    const pesanan = {
      id: Date.now(),
      tanggal: new Date().toLocaleString("id-ID"),
      pelanggan: {
        nama: $("#nama").val().trim(),
        telepon: $("#telepon").val().trim(),
        ambil: $("#tanggal").val(),
        metode: $("#metode").val(),
        alamat: $("#alamat").val().trim(),
        catatan: $("#catatan").val().trim()
      },
      pembayaran: $("input[name=bayar]:checked").val(),
      items: keranjang,
      kode: localStorage.getItem("promoAktif") || "",
      total: r.total,
      status: "Diproses",
      bayar: "Belum dibayar"
    };

    const riwayat = ambil("riwayatPesanan");
    riwayat.unshift(pesanan);
    simpan("riwayatPesanan", riwayat);
    simpan("keranjang", []);
    localStorage.removeItem("promoAktif");

    this.reset();
    $(".invalid").removeClass("invalid");
    $(".err").hide();
    $("#metode").trigger("change");
    tampilkanSukses(pesanan);
    renderKeranjang();
  });

  $(".modal-tutup").on("click", () => $("#modal").removeClass("buka"));
  $("#modal").on("click", function (e) { if (e.target === this) $(this).removeClass("buka"); });
});
