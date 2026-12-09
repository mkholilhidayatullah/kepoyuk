# KepoYuk — Catatan Integrasi: Login Google + Koin Server-Side + Anti-Bot

Status saat ini: **kode selesai, BELUM aktif.** Selama `assets/js/config.js`
masih kosong, situs berjalan persis seperti sebelumnya (mode tamu, koin
LocalStorage). Ikuti checklist di bawah ini **berurutan** untuk mengaktifkan.

Arsitektur singkat:

```
Browser ──(Supabase Auth, OAuth Google)──► Supabase Auth
   │                                            │
   ├── play.js: event kuis ──► RPC award_event() ──► tabel completions (buku besar)
   │                                            └──► profiles.coins (saldo, hanya RPC yang bisa mengubah)
   └── skor.html: RPC leaderboard() ──► papan skor global publik
```

---

## Checklist go-live

### 1. Buat proyek Supabase (gratis)
- [ ] Daftar di https://supabase.com dengan akun Google Kholi.
- [ ] Buat project baru, contoh nama `kepoyuk`, region **Singapore**
      (paling dekat ke Indonesia), buat database password yang kuat dan
      simpan di tempat aman (jangan kirim lewat chat biasa).
- [ ] Tunggu provisioning selesai (±2 menit).

### 2. Jalankan skema database
- [ ] Buka **SQL Editor** → tempel seluruh isi `supabase/schema.sql` → **Run**.
- [ ] Pastikan tidak ada error. Cek di **Table Editor**: tabel `profiles`
      dan `completions` ada, dan di **Database → Functions** ada
      `award_event` dan `leaderboard`.

### 3. Buat OAuth Client di Google Cloud Console
- [ ] Buka https://console.cloud.google.com → buat project baru, contoh
      nama `KepoYuk`.
- [ ] **APIs & Services → OAuth consent screen**: External, nama aplikasi
      "KepoYuk", email dukungan = email Kholi. Isi seperlunya, simpan.
- [ ] **APIs & Services → Credentials → Create Credentials → OAuth client ID**
      → tipe **Web application**.
- [ ] Di **Authorized redirect URIs**, tambahkan persis:
      `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
      (`<PROJECT-REF>` = awalan subdomain URL proyek Supabase, lihat langkah 5.)
- [ ] Simpan **Client ID** dan **Client Secret** yang dihasilkan.

### 4. Aktifkan provider Google di Supabase Auth
- [ ] Supabase Dashboard → **Authentication → Providers → Google** → Enable.
- [ ] Tempel Client ID dan Client Secret dari langkah 3 → Save.
- [ ] **Authentication → URL Configuration**:
  - Site URL: `https://kepoyuk.pages.dev`
  - Redirect URLs: tambahkan `https://kepoyuk.pages.dev/pages/skor.html`
    (dan, bila mirror GitHub Pages dipakai untuk login, tambahkan juga
    `https://mkholilhidayatullah.github.io/kepoyuk/pages/skor.html` —
    ingat catatan redirectTo di `assets/js/auth.js` soal awalan `/kepoyuk`).

### 5. Isi `assets/js/config.js`
- [ ] Supabase Dashboard → **Settings → API**:
  - `SUPABASE_URL` = Project URL (`https://<PROJECT-REF>.supabase.co`)
  - `SUPABASE_ANON_KEY` = kunci **anon public**
  - ⚠️ JANGAN PERNAH memakai **service_role key** di file ini atau di mana
    pun di sisi klien.
- [ ] `TURNSTILE_SITE_KEY` diisi setelah langkah 6 (boleh menyusul).

### 6. Buat widget Cloudflare Turnstile
- [ ] Cloudflare Dashboard (akun yang sama dengan Pages) → **Turnstile →
      Add widget**: nama `KepoYuk Giveaway`, domain `kepoyuk.pages.dev`,
      mode **Managed**.
- [ ] Tempel **Site Key** ke `TURNSTILE_SITE_KEY` di `config.js`.
- [ ] **Secret Key** disimpan aman di sisi server saja — jangan ditaruh di
      repo/situs. (Dipakai nanti saat verifikasi token benar-benar ditegakkan
      di server; lihat "Batasan jujur" di bawah.)

### 7. Perbarui halaman Privasi SEBELUM mengaktifkan
- [ ] `pages/privasi.html` saat ini menyatakan KepoYuk tidak mengumpulkan
      data pribadi — itu berubah untuk pemain yang login. Tambahkan bagian:
      nama & foto profil dari akun Google, alamat email akun, dan saldo koin
      disimpan di server (Supabase) untuk pemain yang masuk; pemain tamu
      tetap 100% lokal. Jangan aktifkan config sebelum ini beres.

### 8. Deploy & uji (lihat checklist pengujian di bawah)
- [ ] Push/deploy seperti biasa (Cloudflare Pages + GitHub Pages).
- [ ] Jalankan checklist pengujian, baru umumkan fitur login ke pengunjung.

---

## Checklist pengujian setelah aktif

- [ ] Buka situs sebagai tamu: TIDAK ada error di console, chip koin lokal
      berfungsi, kuis bisa diselesaikan (+10/+2/+5 lokal seperti biasa).
- [ ] Klik **Masuk dengan Google** di header → diarahkan ke Google →
      kembali ke `pages/skor.html` dalam keadaan login (chip avatar+nama
      muncul di header).
- [ ] Di Supabase **Table Editor → profiles**: baris profilmu terbuat
      otomatis dengan nama & avatar Google, coins = 0.
- [ ] Selesaikan 1 kuis dalam keadaan login → toast kedua menampilkan
      "Saldo akun: 10 Koin Kepo"; baris `complete_first` muncul di
      `completions`; `profiles.coins` = 10.
- [ ] Selesaikan kuis yang sama lagi (sebagai login) → saldo naik jadi 12
      (+2), dan setelah 3 pengulangan berbayar di hari yang sama, saldo
      berhenti naik untuk kuis itu (aturan server).
- [ ] Klik Bagikan via WhatsApp → +5 sekali; klik lagi → saldo tidak berubah.
- [ ] Coba curang dari DevTools console saat login:
      `supabase` tidak terekspos global, jadi uji lewat REST/SQL editor:
      jalankan sebagai user biasa (mis. dari SQL editor dengan role
      authenticated tidak praktis — cara termudah: dari browser, panggil
      `KEPOYUK_AUTH.awardEventServer('<id-yang-sama>', 'complete_first')`
      berkali-kali di console → saldo TIDAK boleh naik lebih dari sekali).
- [ ] Coba ubah koin langsung: dari console browser panggil REST update ke
      `/rest/v1/profiles` — harus ditolak (tidak ada izin UPDATE pada kolom
      coins).
- [ ] Buka `pages/skor.html` sebagai tamu (logout): Papan Skor Global
      menampilkan 20 teratas termasuk akun uji tadi.
- [ ] Logout → header kembali menampilkan tombol Masuk; chip koin kembali
      ke saldo lokal tamu.
- [ ] Di `pages/giveaway.html`: widget Turnstile tampil di atas tombol
      daftar WhatsApp (hanya bila site key sudah diisi).

---

## Batasan jujur (jangan dilebih-lebihkan ke siapa pun)

1. **Turnstile di sisi klien saja tidak menghentikan bot yang bertekad.**
   Widget itu hanya menambah gesekan; token-nya baru berarti setelah
   diverifikasi di server dengan secret key. Selama pendaftaran giveaway
   masih manual lewat WhatsApp, lapisan anti-bot yang benar-benar bekerja
   adalah: (a) aturan RPC di server, (b) peninjauan manual pendaftaran.
2. **Perlindungan utama anti-farming adalah aturan di `award_event()`** —
   +10 hanya sekali per kuis per akun, share +5 sekali, pengulangan dibatasi
   3×/hari/kuis — **ditambah biaya membuat akun Google**: satu akun Google
   per petani koin. Itu menaikkan biaya farming jauh di atas nilai koin
   hiburan (yang memang tidak bisa ditukar uang).
3. Koin tamu (LocalStorage) tetap bisa diedit oleh pemilik perangkatnya
   sendiri lewat DevTools — itu memang datanya sendiri dan tidak
   memengaruhi siapa pun. Hanya saldo **akun login** yang terlindungi,
   dan hanya saldo akun yang tampil di papan skor global.
4. Kuota gratis Supabase: proyek free bisa **pause** setelah ±7 hari tanpa
   aktivitas (per riset free-for-dev). Situs tetap jalan sebagai tamu saat
   itu; login pulih setelah proyek di-unpause dari dashboard. Pantau ini
   bila login sudah diumumkan.
5. `schema.sql` ditulis dengan hati-hati tetapi **belum diuji di Supabase
   sungguhan** (tidak ada database live saat penulisan). Jalankan di proyek
   baru dan ikuti checklist pengujian di atas sebelum mengumumkan fitur ini.
