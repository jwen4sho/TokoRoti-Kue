// ===== FITUR TAMBAHAN SISI PENGGUNA =====
// Berjalan setelah app.js. Membungkus fungsi render yang sudah ada.

// Tema terang / gelap
function terapkanTema(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("tema", t);
  $("#tema-btn").text(t === "light" ? "☾ Gelap" : "☀ Terang");
}

// Rating dan ulasan
const ulasan = () => ambil("ulasan");

function statRating(id) {
  const u = ulasan().filter(x => x.produkId === id);
  if (!u.length) return null;
  return { avg: u.reduce((s, x) => s + x.rating, 0) / u.length, n: u.length };
}

function tempelRating() {
  $(".card").each(function () {
    $(this).find(".rating").remove();
    const id = Number($(this).find(".btn-tambah").attr("data-id"));
    const s = statRating(id);
    $(this).find(".desk, .w-nama").first().after(s
      ? `<div class="rating">★ ${s.avg.toFixed(1)} <small>(${s.n} ulasan)</small></div>`
      : `<div class="rating"><small>Belum ada ulasan</small></div>`);
  });
}

// Bungkus render yang sudah ada agar rating ikut tampil
const _renderBeranda = renderBeranda;
renderBeranda = function () { _renderBeranda(); tempelRating(); };
const _renderKatalog = renderKatalog;
renderKatalog = function () { _renderKatalog(); tempelRating(); renderUlasanSemua(); };

// Aksi di Pesanan Saya: pesan lagi dan beri ulasan
function tambahAksiPesanan() {
  const semua = riwayatSaya();
  const sudahUlas = (oid, pid) => ulasan().some(x => x.orderId === oid && x.produkId === pid);

  $("#daftar-riwayat .pesanan").each(function (i) {
    const o = semua[i];
    if (!o) return;
    if (o.pelanggan.jam) $(this).find(".meta").first().after(`<p class="meta jam-ambil">Jam ambil: ${o.pelanggan.jam}</p>`);

    let html = `<div class="aksi-kecil"><button class="tombol-kecil ghost-kecil" data-pesan-lagi="${o.id}">🔁 Pesan lagi</button></div>`;
    if (o.pembayaran === "QRIS" && !sudahBayar(o)) {
      html += `<div class="aksi-kecil"><button class="tombol-kecil" data-bayar-qris="${o.id}">Bayar dengan QRIS</button></div>`;
    }
    if (sudahSelesai(o)) {
      html += `<div class="aksi-kecil">` + o.items.map(it => sudahUlas(o.id, it.id)
        ? `<span class="muted kecil">✓ ${cariProduk(it.id).nama} sudah diulas</span>`
        : `<button class="tombol-kecil" data-ulas-oid="${o.id}" data-ulas-pid="${it.id}">⭐ Ulas ${cariProduk(it.id).nama}</button>`
      ).join("") + `</div>`;
    }
    $(this).append(html);
    $(this).append(aksiKelola(o));
  });
}

const _renderPesananSaya = renderPesananSaya;
renderPesananSaya = function () { _renderPesananSaya(); tambahAksiPesanan(); };

$(function () {
  // Tombol tema di header
  $("nav").append(`<button id="tema-btn" class="tombol-kecil ghost-kecil tema-btn"></button>`);
  $(document).on("click", "#tema-btn", () =>
    terapkanTema(localStorage.getItem("tema") === "light" ? "dark" : "light"));
  terapkanTema(localStorage.getItem("tema") || "dark");

  // Pesan lagi: masukkan item pesanan lama ke keranjang
  $(document).on("click", "[data-pesan-lagi]", function () {
    const o = ambil("riwayatPesanan").find(x => x.id === Number($(this).attr("data-pesan-lagi")));
    if (!o) return;
    o.items.forEach(it => tambahKeranjang(it.id, it.varian, it.qty));
    updateBadge();
    showToast("Pesanan dimasukkan ke keranjang");
    location.href = "keranjang.html";
  });

  // Modal ulasan
  $("body").append(`
    <div id="modal-ulasan" class="modal" role="dialog" aria-modal="true">
      <div class="modal-kotak">
        <h3>Beri ulasan</h3>
        <p id="ulas-produk" class="muted"></p>
        <div class="bintang-pilih">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} bintang">★</button>`).join("")}</div>
        <textarea id="ulas-teks" rows="3" placeholder="Ceritakan pengalamanmu (min. 5 karakter)"></textarea>
        <div class="aksi-kecil" style="justify-content:center">
          <button id="ulas-kirim" class="tombol">Kirim ulasan</button>
          <button class="tombol-kecil ghost-kecil ulas-tutup">Batal</button>
        </div>
      </div>
    </div>`);

  let ulasState = null;
  const setBintang = n => {
    $("#modal-ulasan .bintang-pilih button").each(function () {
      $(this).toggleClass("on", Number($(this).attr("data-n")) <= n);
    });
  };

  $(document).on("click", "[data-ulas-oid]", function () {
    ulasState = {
      orderId: Number($(this).attr("data-ulas-oid")),
      produkId: Number($(this).attr("data-ulas-pid")),
      rating: 5
    };
    $("#ulas-produk").text(cariProduk(ulasState.produkId).nama);
    $("#ulas-teks").val("");
    setBintang(5);
    $("#modal-ulasan").addClass("buka");
  });

  $("#modal-ulasan .bintang-pilih").on("click", "button", function () {
    if (!ulasState) return;
    ulasState.rating = Number($(this).attr("data-n"));
    setBintang(ulasState.rating);
  });

  $("#modal-ulasan .ulas-tutup").on("click", () => $("#modal-ulasan").removeClass("buka"));

  $("#ulas-kirim").on("click", () => {
    const teks = $("#ulas-teks").val().trim();
    if (!ulasState) return;
    if (teks.length < 5) return showToast("Tulis ulasan minimal 5 karakter.");
    const pesanan = ambil("riwayatPesanan").find(o => o.id === ulasState.orderId);
    const list = ulasan();
    list.unshift({
      orderId: ulasState.orderId,
      produkId: ulasState.produkId,
      rating: ulasState.rating,
      komentar: teks,
      nama: pesanan ? pesanan.pelanggan.nama : "Pelanggan",
      telepon: pesanan ? pesanan.pelanggan.telepon : "",
      tanggal: new Date().toLocaleDateString("id-ID")
    });
    simpan("ulasan", list);
    $("#modal-ulasan").removeClass("buka");
    showToast("Terima kasih atas ulasanmu! ⭐");
    renderPesananSaya();
  });

  // Pilihan jam ambil di checkout
  if ($("#form-pesan").length) {
    $("#tanggal").closest("label").after(`
      <label>Jam ambil
        <select id="jam">
          ${["08.00–10.00", "10.00–12.00", "12.00–14.00", "14.00–16.00", "16.00–18.00"]
            .map(j => `<option>${j}</option>`).join("")}
        </select>
      </label>`);

    // Catat jam yang dipilih sebelum form di-reset oleh app.js
    let jamTerkirim = null, jumlahSebelum = 0;
    window.addEventListener("submit", e => {
      if (e.target.id === "form-pesan") {
        jamTerkirim = $("#jam").val();
        jumlahSebelum = ambil("riwayatPesanan").length;
      }
    }, true);

    document.getElementById("form-pesan").addEventListener("submit", () => {
      const r = ambil("riwayatPesanan");
      if (r.length > jumlahSebelum) {
        r[0].pelanggan.jam = jamTerkirim;
        simpan("riwayatPesanan", r);
      }
    });
  }
});

// ===== KATALOG: WIDGET RINGKAS + DETAIL PRODUK =====
function widgetHTML(p) {
  const fav = favorit().includes(p.id);
  return `
    <article class="card widget" data-buka="${p.id}" tabindex="0" role="button" aria-label="Lihat detail ${p.nama}">
      <img class="w-foto" src="${p.gambar}" alt="${p.nama}" loading="lazy">
      <div class="w-info">
        <div class="w-atas">
          <span class="w-kat">${p.kategori}</span>
          <button class="fav ${fav ? "aktif" : ""}" data-id="${p.id}" aria-label="Tambah favorit">♥</button>
        </div>
        <h3 class="w-nama">${p.nama}</h3>
        <div class="w-bawah">
          <span class="harga">${rupiah(p.varian[0].harga)}</span>
          <span class="w-lihat">Detail →</span>
        </div>
      </div>
    </article>`;
}

// ===== DATA DETAIL PRODUK (rasa & pembuatan) =====
// Teks ini contoh. Silakan sesuaikan dengan resep asli toko.
const DETAIL = {
  1: { rasa: "Gandum utuh yang lembut dengan rasa manis alami dan sedikit gurih.",
       buat: "Adonan gandum diuleni, difermentasi sekitar 2 jam, lalu dipanggang sampai kulitnya kecokelatan." },
  2: { rasa: "Renyah di luar, lembut di dalam, dengan aroma mentega yang kuat.",
       buat: "Adonan dan mentega dilipat berlapis-lapis, didinginkan, lalu dipanggang sampai mengembang." },
  3: { rasa: "Manis gula halus dengan tekstur empuk di setiap gigitan.",
       buat: "Adonan dibentuk donat, difermentasi singkat, digoreng dengan minyak panas, lalu ditaburi gula." },
  4: { rasa: "Cokelat pekat dengan tekstur padat dan lembut.",
       buat: "Adonan cokelat dikukus perlahan dalam loyang sampai matang dan lembap, tanpa oven." },
  5: { rasa: "Wangi daun pandan asli dengan rasa manis ringan dan tekstur lembut.",
       buat: "Adonan bolu pandan dikukus sampai matang, didinginkan, lalu dipotong sesuai pilihan." },
  6: { rasa: "Cokelat merah yang lembut dengan krim keju yang gurih dan manis.",
       buat: "Bolu merah dipanggang, lalu dilapisi krim keju dan dihias sebelum disajikan." }
};

// ===== BINTANG =====
function bintangHTML(rata) {
  const r = Math.round(rata);
  return "★".repeat(r) + "☆".repeat(5 - r);
}

// ===== TILE KATALOG (gaya feed Instagram) =====
function tileHTML(p) {
  const s = statRating(p.id);
  const rating = s
    ? `<span class="bintang-kecil">${bintangHTML(s.avg)}</span> <b>${s.avg.toFixed(1)}</b> <small>(${s.n})</small>`
    : `<small>Belum ada ulasan</small>`;
  const terbaru = ulasan().find(u => u.produkId === p.id);
  return `
    <article class="ig-tile" data-buka="${p.id}" tabindex="0" role="button" aria-label="Lihat detail ${p.nama}">
      <div class="ig-foto">
        <img src="${p.gambar}" alt="${p.nama}" loading="lazy">
        ${p.tag ? `<span class="ig-tag">${p.tag}</span>` : ""}
      </div>
      <div class="ig-info">
        <h3>${p.nama}</h3>
        <div class="ig-meta"><span class="rating">${rating}</span><span class="harga">${rupiah(p.varian[0].harga)}</span></div>
        ${terbaru ? `<p class="ig-ulasan">“${terbaru.komentar}”</p>` : ""}
      </div>
    </article>`;
}

// ===== WIDGET BERANDA (tetap dipakai) =====
function widgetHTML(p) {
  const fav = favorit().includes(p.id);
  return `
    <article class="card widget" data-buka="${p.id}" tabindex="0" role="button" aria-label="Lihat detail ${p.nama}">
      <img class="w-foto" src="${p.gambar}" alt="${p.nama}" loading="lazy">
      <div class="w-info">
        <div class="w-atas">
          <span class="w-kat">${p.kategori}</span>
          <button class="fav ${fav ? "aktif" : ""}" data-id="${p.id}" aria-label="Tambah favorit">♥</button>
        </div>
        <h3 class="w-nama">${p.nama}</h3>
        <div class="w-bawah">
          <span class="harga">${rupiah(p.varian[0].harga)}</span>
          <span class="w-lihat">Detail →</span>
        </div>
      </div>
    </article>`;
}

// ===== ULASAN: SIAPA YANG BOLEH =====
// Harus login, pernah membeli produk (pesanan selesai), dan belum pernah mengulas produk ini.
function bisaUlas(produkId) {
  const s = sesi();
  if (!s) return { bisa: false, alasan: "login" };
  const pesananBeli = ambil("riwayatPesanan").find(o =>
    o.pelanggan.telepon === s.telepon && sudahSelesai(o) && o.items.some(it => it.id === produkId));
  if (!pesananBeli) return { bisa: false, alasan: "beli" };
  const sudah = ulasan().some(u => u.produkId === produkId && u.telepon === s.telepon);
  if (sudah) return { bisa: false, alasan: "sudah" };
  return { bisa: true, orderId: pesananBeli.id };
}

// ===== DETAIL PRODUK =====
function bukaDetail(id) {
  const p = cariProduk(id);
  if (!p) return;
  const info = DETAIL[id];
  const opsi = p.varian.map(v => `<option>${v.nama}</option>`).join("");
  const fav = favorit().includes(id);
  const s = statRating(id);
  const daftar = ulasan().filter(u => u.produkId === id);

  const bintang = n => "★".repeat(n) + "☆".repeat(5 - n);
  const listUlas = daftar.length
    ? daftar.slice(0, 10).map(u => `
        <li class="ulas-item">
          <div class="ulas-head"><b>${u.nama}</b><span class="bintang-kecil">${bintang(u.rating)}</span></div>
          <p>${u.komentar}</p>
          <small class="muted">${u.tanggal || ""}</small>
        </li>`).join("")
    : `<li class="muted">Belum ada ulasan untuk produk ini.</li>`;

  const cek = bisaUlas(id);
  const pesanUlas = {
    login: `<p class="muted kecil">Masuk untuk memberi ulasan setelah membeli produk ini.</p>
            <button type="button" class="tombol-kecil" id="detail-masuk">Masuk / Daftar</button>`,
    beli: `<p class="muted kecil">Ulasan bisa diberikan setelah kamu membeli produk ini dan pesananmu selesai.</p>`,
    sudah: `<p class="muted kecil">Kamu sudah memberi ulasan untuk produk ini. Terima kasih!</p>`
  };
  const formUlas = cek.bisa ? `
    <form id="detail-ulas-form" class="ulas-form" data-id="${id}" data-rating="5" novalidate>
      <p><b>Beri ulasanmu</b></p>
      <div class="bintang-pilih" id="detail-bintang">
        ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="on" data-n="${n}" aria-label="${n} bintang">★</button>`).join("")}
      </div>
      <textarea id="detail-ulas-teks" rows="3" placeholder="Bagaimana rasanya menurutmu?"></textarea>
      <button type="submit" class="tombol-kecil">Kirim ulasan</button>
    </form>` : pesanUlas[cek.alasan];

  $("#detail-isi").html(`
    <button type="button" class="tutup-detail" data-tutup-detail aria-label="Tutup">✕</button>
    <img class="detail-foto" src="${p.gambar}" alt="${p.nama}">
    <div class="detail-info">
      <div><span class="w-kat">${p.kategori}</span>${p.tag ? ` <span class="w-kat">${p.tag}</span>` : ""}</div>
      <h3>${p.nama}</h3>
      <div class="detail-harga" id="detail-harga">${rupiah(p.varian[0].harga)}</div>
      ${p.bundel ? `<small class="muted">Harga normal <s>${rupiah(p.normal)}</s></small>` : ""}
      <label>Varian <select id="detail-varian">${opsi}</select></label>
      <div class="detail-aksi">
        <label class="qty-label">Jumlah <input type="number" id="detail-qty" min="1" max="50" value="1"></label>
        <button type="button" class="tombol" id="detail-tambah" data-id="${p.id}">+ Keranjang</button>
      </div>
      <button type="button" class="tombol-kecil ghost-kecil detail-fav" id="detail-fav" data-id="${p.id}">${fav ? "♥ Favorit" : "♡ Tambah favorit"}</button>

      <div class="detail-blok">
        <h4>Rasa</h4>
        <p>${info ? info.rasa : p.deskripsi}</p>
      </div>
      ${info ? `<div class="detail-blok"><h4>Pembuatan</h4><p>${info.buat}</p></div>` : ""}

      <div class="detail-blok">
        <h4>Rating & ulasan</h4>
        <div class="rating-besar">
          <span class="angka">${s ? s.avg.toFixed(1) : "–"}</span>
          <div><span class="bintang-kecil">${s ? bintang(Math.round(s.avg)) : "Belum ada"}</span>
          <small class="muted">${s ? s.n + " ulasan" : "Jadilah yang pertama mengulas"}</small></div>
        </div>
        ${formUlas}
        <ul class="ulas-list">${listUlas}</ul>
      </div>
    </div>`);
  $("#modal-produk").addClass("buka");
}

$(function () {
  if (!$("nav").length) return;

  $("body").append(`
    <div id="modal-produk" class="modal" role="dialog" aria-modal="true">
      <div class="modal-kotak detail-kotak" id="detail-isi"></div>
    </div>`);

  $(document).on("click", "[data-buka]", function (e) {
    if ($(e.target).closest(".fav").length) return; // tombol favorit tidak membuka detail
    bukaDetail(Number($(this).attr("data-buka")));
  });
  $(document).on("keydown", "[data-buka]", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bukaDetail(Number($(this).attr("data-buka"))); }
  });
  $(document).on("click", "[data-tutup-detail]", () => $("#modal-produk").removeClass("buka"));
  $("#modal-produk").on("click", function (e) { if (e.target === this) $(this).removeClass("buka"); });

  $(document).on("change", "#detail-varian", function () {
    const p = cariProduk(Number($("#detail-tambah").attr("data-id")));
    $("#detail-harga").text(rupiah(cariVarian(p, this.value).harga));
  });

  $(document).on("click", "#detail-tambah", function () {
    const id = Number($(this).attr("data-id"));
    const varian = $("#detail-varian").val();
    const qty = parseInt($("#detail-qty").val(), 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) return showToast("Jumlah harus antara 1 sampai 50.");
    tambahKeranjang(id, varian, qty);
    showToast(`${cariProduk(id).nama} (${varian}) x${qty} ditambahkan`);
    updateBadge();
    $("#modal-produk").removeClass("buka");
  });

  $(document).on("click", "#detail-fav", function () {
    const id = Number($(this).attr("data-id"));
    let f = favorit();
    f = f.includes(id) ? f.filter(x => x !== id) : [...f, id];
    simpan("favorit", f);
    $(this).text(f.includes(id) ? "♥ Favorit" : "♡ Tambah favorit");
    renderKatalog();
  });
});


// ===== ULASAN SEMUA PRODUK (di bawah katalog) =====
function renderUlasanSemua() {
  const semua = ulasan();
  const rataSemua = semua.length ? semua.reduce((s, u) => s + u.rating, 0) / semua.length : null;

  $("#ulasan-ringkas").html(rataSemua === null
    ? `<p class="muted">Belum ada ulasan.</p>`
    : `<div class="rating-besar">
         <span class="angka">${rataSemua.toFixed(1)}</span>
         <div><span class="bintang-kecil">${bintangHTML(rataSemua)}</span>
         <small class="muted">rata-rata dari ${semua.length} ulasan</small></div>
       </div>`);

  $("#ulasan-produk").html(PRODUK.map(p => {
    const s = statRating(p.id);
    const rating = s
      ? `<span class="bintang-kecil">${bintangHTML(s.avg)}</span> <b>${s.avg.toFixed(1)}</b> <small class="muted">(${s.n})</small>`
      : `<small class="muted">Belum ada</small>`;
    return `<li class="rp-item"><img src="${p.gambar}" alt="">
      <span class="rp-nama">${p.nama}</span><span class="rp-rating">${rating}</span></li>`;
  }).join(""));

  $("#ulasan-list").html(semua.length
    ? semua.map(u => {
        const p = cariProduk(u.produkId);
        return `<li class="ulas-item">
          <div class="ulas-head"><b>${u.nama} <small class="muted">· ${p ? p.nama : ""}</small></b>
            <span class="bintang-kecil">${bintangHTML(u.rating)}</span></div>
          <p>${u.komentar}</p>
          <small class="muted">${u.tanggal || ""}</small>
        </li>`;
      }).join("")
    : `<li class="muted">Belum ada ulasan.</li>`);
}

// ===== EVENT: ULASAN & FAVORIT DI DETAIL =====
$(function () {
  if (!$("nav").length) return;

  $(document).on("click", "#detail-bintang button", function () {
    const n = Number($(this).attr("data-n"));
    $("#detail-ulas-form").attr("data-rating", n);
    $("#detail-bintang button").each(function () {
      $(this).toggleClass("on", Number($(this).attr("data-n")) <= n);
    });
  });

  $(document).on("submit", "#detail-ulas-form", function (e) {
    e.preventDefault();
    const id = Number($(this).attr("data-id"));
    const rating = Number($(this).attr("data-rating"));
    const teks = $("#detail-ulas-teks").val().trim();
    const cek = bisaUlas(id);
    if (!cek.bisa) return showToast("Ulasan tidak bisa dikirim.");
    if (teks.length < 5) return showToast("Tulis ulasan minimal 5 karakter.");
    const s = sesi();
    const list = ulasan();
    list.unshift({
      orderId: cek.orderId, produkId: id, rating, komentar: teks,
      nama: s.nama, telepon: s.telepon,
      tanggal: new Date().toLocaleDateString("id-ID")
    });
    simpan("ulasan", list);
    showToast("Terima kasih atas ulasanmu! ⭐");
    bukaDetail(id);
    renderKatalog();
  });

  $(document).on("click", "#detail-masuk", () => {
    $("#modal-produk").removeClass("buka");
    bukaLogin("Masuk untuk memberi ulasan produk.");
  });

});


// ===== PEMBAYARAN QRIS (SIMULASI) =====
// QR ini palsu: dibuat dari pola acak yang ditentukan oleh nomor pesanan.
function qrisSVG(seed) {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const acak = () => { h = (h * 1103515245 + 12345) >>> 0; return (h >> 16) & 1; };
  const N = 21;
  const isFinder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  let sel = "";
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (isFinder(x, y)) continue;
      if (acak()) sel += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }
  const sudut = (fx, fy) =>
    `<rect x="${fx}" y="${fy}" width="7" height="7" fill="#170d08"/>` +
    `<rect x="${fx + 1}" y="${fy + 1}" width="5" height="5" fill="#ffffff"/>` +
    `<rect x="${fx + 2}" y="${fy + 2}" width="3" height="3" fill="#170d08"/>`;
  return `<svg viewBox="0 0 ${N} ${N}" class="qris-svg" shape-rendering="crispEdges" role="img" aria-label="QR QRIS simulasi">` +
    `<rect width="${N}" height="${N}" fill="#ffffff"/><g fill="#170d08">${sel}</g>` +
    sudut(0, 0) + sudut(N - 7, 0) + sudut(0, N - 7) + `</svg>`;
}

function bukaQRIS(id) {
  const o = ambil("riwayatPesanan").find(x => x.id === id);
  if (!o) return;
  $("#qris-isi").html(`
    <button type="button" class="tutup-detail" data-tutup-qris aria-label="Tutup">✕</button>
    <h3>Bayar dengan QRIS</h3>
    <p class="muted kecil">Pesanan #${String(o.id).slice(-6)} · ${o.pelanggan.nama}</p>
    <div class="qris-kotak">${qrisSVG(o.id)}</div>
    <p class="qris-total">${rupiah(o.total)}</p>
    <p class="muted kecil">Simulasi: QR ini palsu untuk demo. Tidak ada uang yang berpindah.</p>
    ${sudahBayar(o)
      ? `<p class="segmen setia">Sudah dibayar ✓</p>`
      : `<button type="button" class="tombol" data-sim-bayar="${o.id}">Simulasikan pembayaran berhasil</button>`}
  `);
  $("#modal-qris").addClass("buka");
}

$(function () {
  if (!$("nav").length) return;

  $("body").append(`<div id="modal-qris" class="modal" role="dialog" aria-modal="true"><div class="modal-kotak detail-kotak" id="qris-isi"></div></div>`);

  $(document).on("click", "[data-bayar-qris]", function () { bukaQRIS(Number($(this).attr("data-bayar-qris"))); });
  $(document).on("click", "[data-tutup-qris]", () => $("#modal-qris").removeClass("buka"));
  $("#modal-qris").on("click", function (e) { if (e.target === this) $(this).removeClass("buka"); });

  $(document).on("click", "[data-sim-bayar]", function () {
    const id = Number($(this).attr("data-sim-bayar"));
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === id);
    if (!o) return;
    o.bayar = "Sudah dibayar";
    o.log = [...(o.log || []), { status: "Pembayaran QRIS selesai", waktu: new Date().toLocaleString("id-ID") }];
    simpan("riwayatPesanan", r);
    $("#modal-qris").removeClass("buka");
    showToast("Pembayaran berhasil (simulasi) ✓");
    if ($("#daftar-riwayat").length) renderPesananSaya();
  });
});


// ===== KELOLA PESANAN OLEH PELANGGAN =====
// Ubah metode bayar (sebelum dibayar), batalkan pesanan, dan isi data refund.
function aksiKelola(o) {
  if (dibatalkan(o)) {
    const r = o.refund;
    if (r && r.status === "Menunggu rekening") {
      return `<p class="muted kecil">${r.catatan ? r.catatan : "Isi data rekening untuk refund."}</p>
              <div class="aksi-kecil"><button class="tombol-kecil" data-isi-refund="${o.id}">Isi data rekening refund</button></div>`;
    }
    if (r && r.status === "Diproses") return `<p class="muted kecil">Refund sedang diproses ke ${r.bank}.</p>`;
    if (r && r.status === "Berhasil") return `<p class="segmen setia">Refund berhasil ke ${r.bank} ✓</p>`;
    return "";
  }
  if (sudahSelesai(o)) return "";
  let h = `<div class="aksi-kecil">`;
  if (!sudahBayar(o)) h += `<button class="tombol-kecil ghost-kecil" data-ubah-bayar="${o.id}">Ubah metode bayar</button>`;
  h += `<button class="tombol-kecil ghost-kecil" data-batal="${o.id}">Batalkan pesanan</button></div>`;
  return h;
}

function tampilkanKelola(judul, isi) {
  $("#kelola-isi").html(`
    <button type="button" class="tutup-detail" data-tutup-kelola aria-label="Tutup">✕</button>
    <h3>${judul}</h3>${isi}`);
  $("#modal-kelola").addClass("buka");
}

function bukaUbahBayar(id) {
  const o = ambil("riwayatPesanan").find(x => x.id === id);
  if (!o) return;
  tampilkanKelola("Ubah metode pembayaran", `
    <p class="muted kecil">Pesanan #${String(o.id).slice(-6)} · total ${rupiah(o.total)}</p>
    <form id="form-ubah-bayar" data-id="${o.id}" class="form-kelola">
      <label class="pilih"><input type="radio" name="bayar-baru" value="Tunai" ${o.pembayaran === "Tunai" ? "checked" : ""}> Tunai</label>
      <label class="pilih"><input type="radio" name="bayar-baru" value="QRIS" ${o.pembayaran === "QRIS" ? "checked" : ""}> QRIS</label>
      <button type="submit" class="tombol">Simpan metode</button>
    </form>`);
}

function bukaFormRefund(id) {
  const o = ambil("riwayatPesanan").find(x => x.id === id);
  if (!o) return;
  tampilkanKelola("Refund pesanan", `
    <p class="muted kecil">Pesanan #${String(o.id).slice(-6)} dibatalkan. Dana sebesar <b>${rupiah(o.total)}</b> akan dikembalikan ke rekening berikut.</p>
    <form id="form-refund" data-id="${o.id}" class="form-kelola" novalidate>
      <label>Bank / e-wallet tujuan
        <select id="refund-bank">
          <option value="">-- Pilih bank atau e-wallet --</option>
          ${BANK_LIST.map(b => `<option>${b}</option>`).join("")}
        </select>
        <span class="err" id="err-refund-bank"></span>
      </label>
      <label>Nomor rekening
        <input type="text" id="refund-rek" inputmode="numeric" placeholder="contoh: 1234567890">
        <span class="err" id="err-refund-rek"></span>
      </label>
      <label>Nama pemilik rekening
        <input type="text" id="refund-nama" placeholder="sesuai buku tabungan">
        <span class="err" id="err-refund-nama"></span>
      </label>
      <button type="submit" class="tombol">Kirim data refund</button>
    </form>`);
}

$(function () {
  if (!$("nav").length) return;

  $("body").append(`<div id="modal-kelola" class="modal" role="dialog" aria-modal="true"><div class="modal-kotak detail-kotak" id="kelola-isi"></div></div>`);
  $(document).on("click", "[data-tutup-kelola]", () => $("#modal-kelola").removeClass("buka"));
  $("#modal-kelola").on("click", function (e) { if (e.target === this) $(this).removeClass("buka"); });

  $(document).on("click", "[data-ubah-bayar]", function () { bukaUbahBayar(Number($(this).attr("data-ubah-bayar"))); });
  $(document).on("click", "[data-isi-refund]", function () { bukaFormRefund(Number($(this).attr("data-isi-refund"))); });

  $(document).on("submit", "#form-ubah-bayar", function (e) {
    e.preventDefault();
    const id = Number($(this).attr("data-id"));
    const baru = $("input[name=bayar-baru]:checked").val();
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === id);
    if (!o || sudahBayar(o)) return showToast("Metode tidak bisa diubah setelah dibayar.");
    if (o.pembayaran === baru) return $("#modal-kelola").removeClass("buka");
    o.pembayaran = baru;
    o.log = [...(o.log || []), { status: `Metode bayar diubah ke ${baru}`, waktu: new Date().toLocaleString("id-ID") }];
    simpan("riwayatPesanan", r);
    $("#modal-kelola").removeClass("buka");
    showToast(`Metode bayar diubah ke ${baru}`);
    renderPesananSaya();
  });

  $(document).on("click", "[data-batal]", function () {
    const id = Number($(this).attr("data-batal"));
    if (!confirm("Batalkan pesanan ini?")) return;
    const o = batalkanPesanan(id);
    if (!o) return showToast("Pesanan tidak bisa dibatalkan.");
    renderPesananSaya();
    if (o.refund) {
      showToast("Pesanan dibatalkan. Isi data rekening untuk refund.");
      bukaFormRefund(id);
    } else {
      showToast("Pesanan dibatalkan.");
    }
  });

  $(document).on("submit", "#form-refund", function (e) {
    e.preventDefault();
    const id = Number($(this).attr("data-id"));
    const rek = $("#refund-rek").val().trim();
    const nama = $("#refund-nama").val().trim();
    const okRek = /^\d{8,20}$/.test(rek);
    const bank = $("#refund-bank").val();
    const okBank = !!bank;
    $("#err-refund-bank").text(okBank ? "" : "Pilih bank atau e-wallet tujuan.").toggle(!okBank);
    const okNama = nama.length >= 3;
    $("#err-refund-rek").text(okRek ? "" : "Nomor rekening 8–20 digit angka.").toggle(!okRek);
    $("#err-refund-nama").text(okNama ? "" : "Nama pemilik minimal 3 karakter.").toggle(!okNama);
    if (!okBank || !okRek || !okNama) return;
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === id);
    if (!o || !o.refund) return;
    o.refund = { status: "Diproses", bank, noRek: rek, namaRek: nama, tanggal: new Date().toLocaleString("id-ID") };
    o.log = [...(o.log || []), { status: "Data refund dikirim pelanggan", waktu: new Date().toLocaleString("id-ID") }];
    simpan("riwayatPesanan", r);
    $("#modal-kelola").removeClass("buka");
    showToast("Data refund terkirim. Dana akan diproses admin.");
    renderPesananSaya();
  });
});


// ===== SINKRON DATA ANTAR TAB (admin ↔ pelanggan) =====
// Event "storage" dipicu browser saat localStorage berubah di tab lain.
window.addEventListener("storage", e => {
  const halaman = document.body.dataset.page;
  if (e.key === "riwayatPesanan" || e.key === "ulasan") {
    if (halaman === "riwayat") renderPesananSaya();
    if (halaman === "katalog") renderKatalog();
    if (halaman === "beranda") renderBeranda();
  }
  if (e.key === "keranjang" || e.key === "promoAktif") {
    if (halaman === "keranjang") renderKeranjang();
    updateBadge();
  }
});
