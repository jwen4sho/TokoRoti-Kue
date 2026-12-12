// Password sederhana untuk sisi browser. Ganti sebelum dipakai.
// Catatan: ini hanya proteksi tampilan, bukan keamanan sungguhan.
const PASSWORD_ADMIN = "jwen123";

$(function () {
  if (sessionStorage.getItem("adminLogin") === "1") bukaDashboard();
  else tampilkanLogin();

  $("#form-login").on("submit", e => {
    e.preventDefault();
    if ($("#pass").val() === PASSWORD_ADMIN) {
      sessionStorage.setItem("adminLogin", "1");
      $("#pass").val("");
      $("#err-login").hide();
      bukaDashboard();
    } else {
      $("#err-login").show();
    }
  });

  $("#logout").on("click", e => {
    e.preventDefault();
    sessionStorage.removeItem("adminLogin");
    location.reload();
  });

  $("#cari-admin, #filter-status").on("input change", renderTabel);

  $("#tabel-pesanan").on("change", ".status", function () {
    const riwayat = ambil("riwayatPesanan");
    const pesanan = riwayat.find(o => o.id === Number($(this).attr("data-id")));
    pesanan.status = this.value;
    simpan("riwayatPesanan", riwayat);
    renderAdmin();
    showToast(`Status #${String(pesanan.id).slice(-6)} diubah menjadi ${pesanan.status}`);
  });

  $("#tabel-pesanan").on("click", "[data-hapus]", function () {
    const id = Number($(this).attr("data-hapus"));
    if (!confirm("Hapus pesanan ini?")) return;
    hapusPesananDari([id]);
    renderAdmin();
    showToast("Pesanan dihapus");
  });

  $("#hapus-semua").on("click", () => {
    if (!confirm("Hapus seluruh riwayat pesanan?")) return;
    hapusPesananDari(ambil("riwayatPesanan").map(o => o.id));
    renderAdmin();
  });

  $("#unduh-csv").on("click", unduhCSV);
});

function tampilkanLogin() {
  $("#login").show();
  $("#dashboard").hide();
  $("#logout").hide();
}

function bukaDashboard() {
  $("#login").hide();
  $("#dashboard").show();
  $("#logout").show();
  $("#tanggal-admin").text(new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }));
  renderAdmin();
}

function renderAdmin() {
  renderStat();
  renderGrafik();
  renderTabel();
}

function renderStat() {
  const semua = ambil("riwayatPesanan");
  const berjalan = semua.filter(o => !sudahSelesai(o) && !dibatalkan(o)).length;
  // Omset bersih = total pesanan yang sudah lunas (refund tidak dihitung)
  const omset = semua.filter(o => sudahBayar(o)).reduce((s, o) => s + o.total, 0);
  const refundProses = semua.filter(o => o.bayar === "Menunggu refund").reduce((s, o) => s + o.total, 0);
  $("#stat-admin").html(`
    <div><b>${semua.length}</b><span>Total pesanan</span></div>
    <div><b>${berjalan}</b><span>Sedang berjalan</span></div>
    <div><b>${rupiah(omset)}</b><span>Omset bersih (lunas)</span></div>
    <div><b>${rupiah(refundProses)}</b><span>Refund diproses</span></div>`);
}

function renderGrafik() {
  const semua = ambil("riwayatPesanan");

  const status = SEMUA_STATUS;
  const jumlah = status.map(s => semua.filter(o => o.status === s).length);
  const maxS = Math.max(1, ...jumlah);
  $("#grafik-status").html(status.map((s, i) => `
    <div class="bar-baris"><span>${s}</span>
      <div class="bar"><i style="width:${jumlah[i] / maxS * 100}%"></i></div>
      <b>${jumlah[i]}</b></div>`).join(""));

  const per = {};
  for (const o of semua) for (const it of o.items) per[it.id] = (per[it.id] || 0) + it.qty;
  const daftar = Object.entries(per)
    .map(([id, q]) => ({ nama: cariProduk(Number(id)).nama, q }))
    .sort((a, b) => b.q - a.q);
  const maxP = Math.max(1, ...daftar.map(d => d.q));
  $("#grafik-produk").html(daftar.length
    ? daftar.map(d => `
      <div class="bar-baris"><span>${d.nama}</span>
        <div class="bar"><i style="width:${d.q / maxP * 100}%"></i></div>
        <b>${d.q}</b></div>`).join("")
    : `<p class="muted">Belum ada penjualan.</p>`);
}

function renderTabel() {
  const semua = ambil("riwayatPesanan");
  const kata = $("#cari-admin").val().trim().toLowerCase();
  const filter = $("#filter-status").val();

  const list = semua.filter(o =>
    (filter === "Semua" || o.status === filter) &&
    (!kata ||
      o.pelanggan.nama.toLowerCase().includes(kata) ||
      o.pelanggan.telepon.includes(kata) ||
      String(o.id).slice(-6).includes(kata))
  );

  $("#kosong-admin").toggle(list.length === 0);
  $("#tabel-pesanan").html(list.map(o => {
    const items = o.items.map(it => `${cariProduk(it.id).nama} (${it.varian}) x${it.qty}`).join("<br>");
    const opsi = tahapUntuk(o)
      .map(s => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("");
    const detail = [
      `Ambil: ${o.pelanggan.ambil}`,
      o.pelanggan.alamat ? `Alamat: ${o.pelanggan.alamat}` : "",
      o.pelanggan.catatan ? `Catatan: ${o.pelanggan.catatan}` : ""
    ].filter(Boolean).join("<br>");
    return `
      <tr data-status="${o.status}">
        <td><b>#${String(o.id).slice(-6)}</b><br><small>${o.tanggal}</small></td>
        <td>${o.pelanggan.nama}<br><small>${o.pelanggan.telepon} · ${o.pelanggan.metode}</small><br><small>${detail}</small></td>
        <td>${items}</td>
        <td><b>${rupiah(o.total)}</b><br><small>${o.pembayaran}</small><br><span class="segmen ${sudahBayar(o) ? "setia" : ""}">${o.bayar}</span>${sudahBayar(o) ? "" : ` <button class="tombol-kecil" data-bayar="${o.id}">Tandai lunas</button>`}</td>
        <td>${dibatalkan(o) ? `<span class="segmen">Dibatalkan</span>${refundInfo(o)}` : `<select class="status" data-id="${o.id}">${opsi}</select>`}</td>
        <td><div class="aksi-kecil"><button class="tombol-kecil" data-proses="${o.id}">Proses</button>${dibatalkan(o) ? "" : ` <button class="tombol-kecil ghost-kecil" data-batal-admin="${o.id}">Batalkan</button>`}<button class="tombol-kecil ghost-kecil" data-hapus="${o.id}">Hapus</button></div></td>
      </tr>`;
  }).join(""));
}

function unduhCSV() {
  const semua = ambil("riwayatPesanan");
  if (semua.length === 0) return showToast("Belum ada data untuk diunduh.");
  const baris = ["ID,Tanggal,Nama,Telepon,Metode,Pembayaran,Total,Status"];
  for (const o of semua) {
    baris.push([o.id, `"${o.tanggal}"`, `"${o.pelanggan.nama}"`, o.pelanggan.telepon,
      o.pelanggan.metode, o.pembayaran || "Tunai", o.total, o.status].join(","));
  }
  const blob = new Blob([baris.join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "riwayat-pesanan.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

// Info refund untuk admin: bank, rekening, dan status refund
function refundInfo(o) {
  if (!o.refund) return "";
  const r = o.refund;
  if (r.status === "Menunggu rekening") {
    return `<br><small>${r.catatan ? r.catatan : "Menunggu data rekening pelanggan"}</small>`;
  }
  const pilih = ["Diproses", "Berhasil", "Gagal"]
    .map(x => `<option ${x === r.status ? "selected" : ""}>${x}</option>`).join("");
  return `<br><small>${r.bank} · ${r.noRek} a.n. ${r.namaRek}</small>
    <br><select class="refund-status" data-id="${o.id}">${pilih}</select>`;
}
