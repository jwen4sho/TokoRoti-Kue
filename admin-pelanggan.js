// ===== ADMIN: TAB, PROSES PESANAN, DATA PELANGGAN =====
// Berjalan setelah admin.js. Membungkus renderAdmin agar tab pelanggan ikut diperbarui.

const catatanPelanggan = () => JSON.parse(localStorage.getItem("pelangganCatatan")) || {};
const waLink = (telp, teks) => `https://wa.me/${telp.replace(/^0/, "62")}?text=${encodeURIComponent(teks)}`;

// ----- Tab -----
function bukaTab(id) {
  $(".tab-isi").hide();
  $("#" + id).show();
  $(".tab, .nav-tab").removeClass("aktif").filter(`[data-tab="${id}"]`).addClass("aktif");
  if (id === "tab-pesanan") renderTabel();
  if (id === "tab-pelanggan") renderPelanggan();
  if (id === "tab-dashboard") renderAdmin();
}

// Bungkus renderAdmin agar tab pelanggan ikut diperbarui
const _renderAdmin = renderAdmin;
renderAdmin = function () { _renderAdmin(); renderPelanggan(); };

// ----- Data pelanggan (diambil dari pesanan) -----
function kumpulkanPelanggan() {
  const map = {};
  for (const o of ambil("riwayatPesanan")) {
    const k = o.pelanggan.telepon;
    if (!map[k]) map[k] = { telepon: k, nama: o.pelanggan.nama, pesanan: [], total: 0, terakhir: 0 };
    const p = map[k];
    p.nama = o.pelanggan.nama;
    p.pesanan.push(o);
    p.total += o.total;
    if (o.id > p.terakhir) p.terakhir = o.id;
  }
  return Object.values(map)
    .map(p => ({ ...p, segmen: p.pesanan.length >= 3 ? "Setia" : "Baru" }))
    .sort((a, b) => b.total - a.total);
}

function renderPelanggan() {
  const semua = kumpulkanPelanggan();
  const setia = semua.filter(p => p.segmen === "Setia").length;
  const rata = semua.length ? semua.reduce((s, p) => s + p.total, 0) / semua.length : 0;
  $("#stat-pelanggan").html(`
    <div><b>${semua.length}</b><span>Total pelanggan</span></div>
    <div><b>${setia}</b><span>Pelanggan setia (3+ pesanan)</span></div>
    <div><b>${rupiah(Math.round(rata))}</b><span>Rata-rata belanja</span></div>`);
  $("#jumlah-pelanggan").text(`${semua.length} pelanggan`);

  const kata = $("#cari-pelanggan").val().trim().toLowerCase();
  const seg = $("#filter-segmen").val();
  const list = semua.filter(p =>
    (seg === "Semua" || p.segmen === seg) &&
    (!kata || p.nama.toLowerCase().includes(kata) || p.telepon.includes(kata)));

  $("#kosong-pelanggan").toggle(list.length === 0);
  $("#tabel-pelanggan").html(list.map(p => {
    const akhir = p.pesanan.find(o => o.id === p.terakhir);
    return `
      <tr>
        <td><b>${p.nama}</b></td>
        <td>${p.telepon}</td>
        <td>${p.pesanan.length}</td>
        <td>${rupiah(p.total)}</td>
        <td><small>${akhir ? akhir.tanggal : "-"}</small></td>
        <td><span class="segmen ${p.segmen === "Setia" ? "setia" : ""}">${p.segmen}</span></td>
        <td><button class="tombol-kecil ghost-kecil" data-detail-pelanggan="${p.telepon}">Detail</button></td>
      </tr>`;
  }).join(""));
}

function bukaDetailPelanggan(telp) {
  const p = kumpulkanPelanggan().find(x => x.telepon === telp);
  if (!p) return;
  const catatan = catatanPelanggan()[telp] || "";
  const wa = waLink(telp, `Halo ${p.nama}, terima kasih sudah memesan di Bakery Jwen.co 🥐`);
  const riwayat = p.pesanan.map(o => `
    <li>#${String(o.id).slice(-6)} · ${o.tanggal} · ${o.items.map(it => `${cariProduk(it.id).nama} x${it.qty}`).join(", ")}
      · <b>${rupiah(o.total)}</b> · <span class="segmen">${o.status}</span></li>`).join("");

  $("#isi-modal-pelanggan").html(`
    <div class="modal-head"><h3>${p.nama}</h3><button class="tutup" data-tutup="modal-pelanggan">✕</button></div>
    <p class="meta">📞 ${p.telepon} · <span class="segmen ${p.segmen === "Setia" ? "setia" : ""}">${p.segmen}</span>
      · ${p.pesanan.length} pesanan · total ${rupiah(p.total)}</p>
    <label>Catatan admin (hanya terlihat admin)
      <textarea id="catatan-pelanggan" rows="3">${catatan}</textarea>
    </label>
    <div class="aksi-kecil">
      <button class="tombol-kecil" id="simpan-catatan-pelanggan" data-telp="${telp}">Simpan catatan</button>
      <a class="tombol-kecil ghost-kecil" href="${wa}" target="_blank" rel="noopener">💬 Chat WhatsApp</a>
      <button class="tombol-kecil ghost-kecil" id="hapus-pelanggan" data-telp="${telp}">Hapus data pelanggan</button>
    </div>
    <h4>Riwayat pesanan</h4>
    <ul class="riwayat-list">${riwayat}</ul>`);
  $("#modal-pelanggan").addClass("buka");
}

// ----- Proses pesanan -----
function bukaProses(id) {
  const o = ambil("riwayatPesanan").find(x => x.id === id);
  if (!o) return;
  const tahap = tahapUntuk(o);
  const i = tahap.indexOf(o.status);
  const next = dibatalkan(o) ? undefined : tahap[i + 1];
  const prev = dibatalkan(o) ? undefined : tahap[i - 1];
  const stepper = tahap.map((s, k) => `<span class="langkah ${k <= i ? "lewat" : ""}">${s}</span>`).join("");
  const items = o.items.map(it => `<li>${cariProduk(it.id).nama} (${it.varian}) x${it.qty} · ${rupiah(hargaItem(it) * it.qty)}</li>`).join("");
  const log = (o.log || []).map(l => `<li><b>${l.status}</b> <small>${l.waktu}</small></li>`).join("")
    || `<li><small>Belum ada catatan proses. Dibuat: ${o.tanggal}</small></li>`;
  const teksUpdate = `Halo ${o.pelanggan.nama}, pesanan #${String(o.id).slice(-6)} kamu saat ini: ${o.status}. Terima kasih sudah memesan di Bakery Jwen.co 🥐`;

  $("#isi-modal-pesanan").html(`
    <div class="modal-head"><h3>Pesanan #${String(o.id).slice(-6)}</h3><button class="tutup" data-tutup="modal-pesanan">✕</button></div>
    <div class="progres">${stepper}</div>
    <div class="dua-kolom-form detail">
      <div><small>Pelanggan</small><br><b>${o.pelanggan.nama}</b><br>${o.pelanggan.telepon}</div>
      <div><small>Pengambilan</small><br><b>${o.pelanggan.metode}</b><br>${o.pelanggan.ambil} · ${o.pelanggan.jam || "-"}
        ${o.pelanggan.alamat ? `<br>${o.pelanggan.alamat}` : ""}</div>
    </div>
    ${o.pelanggan.catatan ? `<p class="meta">Catatan pelanggan: ${o.pelanggan.catatan}</p>` : ""}
    <ul class="riwayat-list">${items}</ul>
    <p class="total-kecil">Total <b>${rupiah(o.total)}</b> · ${o.pembayaran || "Tunai"}</p>
    <label>Catatan internal (dapur / kurir)
      <textarea id="catatan-proses" rows="2">${o.catatanAdmin || ""}</textarea>
    </label>
    <div class="aksi-kecil">
      ${prev ? `<button class="tombol-kecil ghost-kecil" data-ubah="${o.id}" data-ke="${prev}">← ${prev}</button>` : ""}
      ${next
        ? `<button class="tombol" data-ubah="${o.id}" data-ke="${next}">Lanjut: ${next} →</button>`
        : `${dibatalkan(o) ? `<span class="segmen">Pesanan dibatalkan</span>` : `<span class="segmen setia">Pesanan selesai ✓</span>`}`}
    </div>
    <div class="aksi-kecil">
      ${sudahBayar(o) ? "" : `<button class="tombol" data-bayar="${o.id}">Tandai sudah dibayar</button>`}
      <button class="tombol-kecil ghost-kecil" id="simpan-catatan-proses" data-id="${o.id}">Simpan catatan</button>
      <button class="tombol-kecil ghost-kecil" id="cetak-struk" data-id="${o.id}">🖨️ Cetak struk</button>
      <a class="tombol-kecil ghost-kecil" href="${waLink(o.pelanggan.telepon, teksUpdate)}" target="_blank" rel="noopener">💬 Kirim update</a>
    </div>
    <h4>Riwayat proses</h4>
    <ul class="riwayat-list">${log}</ul>`);
  $("#modal-pesanan").addClass("buka");
}

function ubahStatus(id, ke) {
  const r = ambil("riwayatPesanan");
  const o = r.find(x => x.id === id);
  if (!o) return;
  o.status = ke;
  o.log = [...(o.log || []), { status: ke, waktu: new Date().toLocaleString("id-ID") }];
  simpan("riwayatPesanan", r);
  renderAdmin();
  bukaProses(id);
  showToast(`Status #${String(id).slice(-6)} → ${ke}`);
}

function cetakStruk(id) {
  const o = ambil("riwayatPesanan").find(x => x.id === id);
  if (!o) return;
  const baris = o.items.map(it => `<p>${cariProduk(it.id).nama} (${it.varian}) x${it.qty}<br>${rupiah(hargaItem(it) * it.qty)}</p>`).join("");
  $("#struk").html(`
    <h2>Bakery Jwen.co</h2>
    <p>Struk #${String(o.id).slice(-6)}<br>${o.tanggal}</p><hr>
    <p>${o.pelanggan.nama} · ${o.pelanggan.telepon}<br>${o.pelanggan.metode} · ${o.pelanggan.ambil}</p><hr>
    ${baris}<hr>
    ${o.pelanggan.metode === "Antar ke alamat" ? `<p>Ongkir<br>${rupiah(ONGKIR)}</p>` : ""}
    <p><b>Total ${rupiah(o.total)}</b><br>${o.pembayaran || "Tunai"}</p>
    <p>Terima kasih! 🥐</p>`);
  window.print();
}

// ----- Inisialisasi -----
$(function () {
  if (!$("#dashboard").length) return;

  $(".tab, .nav-tab").on("click", function (e) {
    e.preventDefault();
    bukaTab($(this).attr("data-tab"));
  });

  $(document).on("click", "[data-proses]", function () { bukaProses(Number($(this).attr("data-proses"))); });
  $(document).on("click", "[data-ubah]", function () {
    ubahStatus(Number($(this).attr("data-ubah")), $(this).attr("data-ke"));
  });
  $(document).on("click", "#simpan-catatan-proses", function () {
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === Number($(this).attr("data-id")));
    if (!o) return;
    o.catatanAdmin = $("#catatan-proses").val().trim();
    simpan("riwayatPesanan", r);
    showToast("Catatan pesanan disimpan");
  });
  $(document).on("click", "#cetak-struk", function () { cetakStruk(Number($(this).attr("data-id"))); });
  // Tandai pembayaran lunas (Tunai diterima di toko/kurir, atau QRIS dikonfirmasi)
  $(document).on("click", "[data-bayar]", function () {
    const id = Number($(this).attr("data-bayar"));
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === id);
    if (!o) return;
    o.bayar = "Sudah dibayar";
    o.log = [...(o.log || []), { status: "Pembayaran: Sudah dibayar", waktu: new Date().toLocaleString("id-ID") }];
    simpan("riwayatPesanan", r);
    renderAdmin();
    showToast("Pembayaran dicatat lunas");
    if ($("#modal-pesanan").hasClass("buka")) bukaProses(id);
  });

  $(document).on("click", "[data-detail-pelanggan]", function () {
    bukaDetailPelanggan($(this).attr("data-detail-pelanggan"));
  });
  $(document).on("click", "#simpan-catatan-pelanggan", function () {
    const c = catatanPelanggan();
    c[$(this).attr("data-telp")] = $("#catatan-pelanggan").val().trim();
    localStorage.setItem("pelangganCatatan", JSON.stringify(c));
    showToast("Catatan pelanggan disimpan");
  });
  $(document).on("click", "#hapus-pelanggan", function () {
    const telp = $(this).attr("data-telp");
    if (!confirm("Hapus semua pesanan pelanggan ini?")) return;
    hapusPesananDari(ambil("riwayatPesanan").filter(o => o.pelanggan.telepon === telp).map(o => o.id));
    $("#modal-pelanggan").removeClass("buka");
    renderAdmin();
    showToast("Data pelanggan dihapus");
  });

  $(document).on("click", "[data-tutup]", function () {
    $("#" + $(this).attr("data-tutup")).removeClass("buka");
  });
  $(".modal").on("click", function (e) { if (e.target === this) $(this).removeClass("buka"); });

  $("#cari-pelanggan, #filter-segmen").on("input change", renderPelanggan);

  // Batalkan pesanan dari admin (sama seperti pelanggan, termasuk refund bila sudah dibayar)
  $(document).on("click", "[data-batal-admin]", function () {
    const id = Number($(this).attr("data-batal-admin"));
    if (!confirm("Batalkan pesanan ini?")) return;
    const o = batalkanPesanan(id);
    if (!o) return showToast("Pesanan tidak bisa dibatalkan.");
    renderAdmin();
    showToast(o.refund ? "Dibatalkan. Menunggu data rekening refund dari pelanggan." : "Pesanan dibatalkan");
  });

  // Admin mengubah status refund: Diproses / Berhasil / Gagal
  $(document).on("change", ".refund-status", function () {
    const id = Number($(this).attr("data-id"));
    const pilih = this.value;
    const r = ambil("riwayatPesanan");
    const o = r.find(x => x.id === id);
    if (!o || !o.refund) return;
    const waktu = new Date().toLocaleString("id-ID");
    if (pilih === "Berhasil") {
      o.refund = { ...o.refund, status: "Berhasil" };
      o.bayar = "Sudah direfund";
    } else if (pilih === "Diproses") {
      o.refund = { ...o.refund, status: "Diproses" };
      o.bayar = "Menunggu refund";
    } else if (pilih === "Gagal") {
      o.refund = { status: "Menunggu rekening", catatan: "Refund gagal. Mohon isi ulang nomor rekening." };
      o.bayar = "Menunggu refund";
    }
    o.log = [...(o.log || []), { status: `Refund: ${pilih}`, waktu }];
    simpan("riwayatPesanan", r);
    renderAdmin();
    showToast(`Refund: ${pilih}`);
  });
});
