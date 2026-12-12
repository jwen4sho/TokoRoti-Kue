// ===== LOGIN PELANGGAN =====
// Katalog dan keranjang bisa dilihat tanpa login.
// Checkout dan Riwayat butuh login. Sesi tersimpan sampai pelanggan menekan "Keluar".
// Catatan: password disimpan polos di localStorage. Hanya untuk demo, bukan untuk produksi.

const sesi = () => JSON.parse(localStorage.getItem("sesiPelanggan"));
const akun = () => ambil("akunPelanggan");

// Pesanan milik akun yang sedang login saja
function riwayatSaya() {
  const s = sesi();
  if (!s) return [];
  return ambil("riwayatPesanan").filter(o => o.pelanggan.telepon === s.telepon);
}

function perbaruiAuthBtn() {
  const s = sesi();
  $("#auth-btn").text(s ? `Halo, ${s.nama.split(" ")[0]} · Keluar` : "Masuk / Daftar");
}

function bukaLogin(pesan) {
  $("#login-pesan").text(pesan || "Masuk atau daftar dengan nomor telepon. Akun baru dibuat otomatis.");
  $("#modal-login").addClass("buka");
}

function tutupLogin() {
  $("#modal-login").removeClass("buka");
}

function logout() {
  localStorage.removeItem("sesiPelanggan");
  perbaruiAuthBtn();
  renderKeranjang();
  tampilkan();
  showToast("Kamu sudah keluar");
}

// Checkout: isi nama dan telepon dari akun, dan beri tahu jika belum login
function isiFormCheckout() {
  const s = sesi();
  if (!s) return;
  if (!$("#nama").val()) $("#nama").val(s.nama);
  if (!$("#telepon").val()) $("#telepon").val(s.telepon);
}

const _renderKeranjang = renderKeranjang;
renderKeranjang = function () {
  _renderKeranjang();
  const sudahLogin = !!sesi();
  $("#notif-login").toggle(!sudahLogin && ambil("keranjang").length > 0)
    .text("Masuk dulu untuk checkout. Keranjangmu tetap tersimpan.");
  if (sudahLogin) isiFormCheckout();
};

// Riwayat: tampilkan ajakan masuk jika belum login
const _renderPesananSayaAuth = renderPesananSaya;
renderPesananSaya = function () {
  if (!sesi()) {
    $("#daftar-riwayat").html(`
      <div class="box kosong-login">
        <p>Masuk untuk melihat riwayat dan memesan ulang.</p>
        <button class="tombol" id="btn-masuk-riwayat">Masuk / Daftar</button>
      </div>`);
    return;
  }
  _renderPesananSayaAuth();
};

$(function () {
  if (!$("nav").length) return;

  // Tombol masuk / keluar di navigasi
  $("nav").append(`<button id="auth-btn" class="tombol-kecil ghost-kecil tema-btn"></button>`);
  perbaruiAuthBtn();
  $(document).on("click", "#auth-btn", () => {
    if (!sesi()) return bukaLogin();
    if (confirm("Keluar dari akun ini?")) logout();
  });
  $(document).on("click", "#btn-masuk-riwayat", () => bukaLogin("Masuk untuk melihat riwayat pesananmu."));

  // Notifikasi di atas form checkout
  if ($("#form-pesan").length) $("#form-pesan").before(`<p id="notif-login" class="notif" style="display:none"></p>`);

  // Modal login / daftar
  $("body").append(`
    <div id="modal-login" class="modal" role="dialog" aria-modal="true">
      <div class="modal-kotak">
        <h3>Masuk / Daftar</h3>
        <p id="login-pesan" class="muted kecil"></p>
        <form id="form-login-pelanggan" novalidate>
          <label>Nama lengkap <span class="muted kecil">(untuk akun baru)</span>
            <input type="text" id="login-nama" autocomplete="name">
          </label>
          <label>No. telepon
            <input type="tel" id="login-telepon" placeholder="08xxxxxxxxxx" autocomplete="tel">
          </label>
          <label>Password
            <input type="password" id="login-pass" autocomplete="current-password">
          </label>
          <button type="submit" class="tombol">Lanjut</button>
        </form>
        <button type="button" class="tombol-kecil ghost-kecil tutup-login" style="margin-top:.8rem">Nanti saja</button>
      </div>
    </div>`);

  $("#form-login-pelanggan").on("submit", function (e) {
    e.preventDefault();
    const nama = $("#login-nama").val().trim();
    const telp = $("#login-telepon").val().trim();
    const pass = $("#login-pass").val();
    if (!/^08\d{8,11}$/.test(telp)) return showToast("Nomor telepon harus diawali 08 (10–13 digit).");
    if (pass.length < 4) return showToast("Password minimal 4 karakter.");

    const daftar = akun();
    let user = daftar.find(a => a.telepon === telp);
    if (user) {
      if (user.password !== pass) return showToast("Password salah.");
    } else {
      if (nama.length < 3) return showToast("Isi nama lengkap untuk membuat akun baru.");
      user = { nama, telepon: telp, password: pass };
      daftar.push(user);
      simpan("akunPelanggan", daftar);
    }

    localStorage.setItem("sesiPelanggan", JSON.stringify({ nama: user.nama, telepon: user.telepon }));
    this.reset();
    tutupLogin();
    perbaruiAuthBtn();
    showToast(`Selamat datang, ${user.nama.split(" ")[0]}!`);
    renderKeranjang();
    tampilkan();
  });

  $(document).on("click", ".tutup-login", tutupLogin);
  $("#modal-login").on("click", function (e) { if (e.target === this) tutupLogin(); });

  // Penjaga checkout: tahan submit jika belum login (dijalankan sebelum handler app.js)
  window.addEventListener("submit", e => {
    if (e.target.id === "form-pesan" && !sesi()) {
      e.preventDefault();
      e.stopImmediatePropagation();
      bukaLogin("Masuk dulu untuk checkout. Keranjangmu tetap tersimpan.");
    }
  }, true);

  if ($("#form-pesan").length) renderKeranjang();
});
