# KepoYuk — Website Kuis Viral

**Tes Dirimu, Tantang Temanmu!** Platform kuis kepribadian & hiburan untuk anak muda, pelajar, dan mahasiswa Indonesia. Dibuat oleh **Ky.id**.

Teknologi: HTML5, CSS3, JavaScript murni, data kuis JS/JSON, LocalStorage. Tanpa API berbayar, tanpa build step. Hosting target: GitHub Pages (gratis).

## Struktur folder

```
kepoyuk/
├── index.html            # Homepage: hero, kategori, populer, terbaru, semua kuis, pencarian
├── main.html             # Halaman bermain kuis + hasil (?id=<slug-kuis>)
├── pages/
│   ├── tentang.html
│   ├── kontak.html       # tombol WhatsApp (ganti nomor sebelum publikasi)
│   ├── privasi.html
│   └── disclaimer.html
├── assets/
│   ├── css/style.css     # desain sesuai referensi: ungu #7138E8, ungu muda #F0E7FF, navy #171638
│   └── js/
│       ├── data.js       # 10 kuis (window.QUIZZES) — sumber data utama
│       ├── site.js       # header & footer bersama (footer: by Ky.id)
│       ├── app.js        # homepage: render kartu, filter kategori, pencarian
│       └── play.js       # mesin kuis: progress, skor, hasil, download kartu (canvas), share WA
├── data/quizzes.json     # salinan data kuis dalam format JSON murni
├── sitemap.xml           # sesuaikan domain di dalamnya sebelum publikasi
├── robots.txt            # sesuaikan URL sitemap sebelum publikasi
└── README.md
```

## Fitur

- Homepage responsif mobile-first mengikuti gambar referensi (navbar, hero ungu muda + karakter, kategori, grid kartu, banner berbagi, footer navy).
- 10 kuis × 6 pertanyaan × 4 hasil unik, 4 kategori: Kepribadian, Asmara, Hiburan, Mahasiswa.
- Pencarian kuis + filter kategori (berfungsi, bukan pajangan).
- Progress bar, penilaian otomatis (skor per tipe hasil), halaman hasil dinamis.
- Download kartu hasil sebagai PNG (digambar dengan Canvas, tanpa library eksternal).
- Bagikan via WhatsApp (hasil + ajakan menantang teman).
- Kuis Populer (diurut dari jumlah dimainkan) & Kuis Terbaru.
- SEO: meta title/description, Open Graph, structured data WebSite, sitemap.xml, robots.txt.
- Area iklan disiapkan (`.ad-slot`, diberi label jelas) untuk AdSense di kemudian hari — bukan iklan palsu.
- Privasi: tidak ada data pribadi yang dikumpulkan; jawaban hanya diproses di browser, LocalStorage hanya penanda lokal.

## Menjalankan lokal

Cukup server statis apa saja, misalnya:

```bash
cd kepoyuk
python3 -m http.server 8080
# buka http://localhost:8080
```

Membuka `index.html` langsung (file://) juga bekerja untuk sebagian besar fitur.

## Deploy gratis ke GitHub Pages

1. Buat repo GitHub baru bernama `kepoyuk` (akun `mkholilhidayatullah`).
2. Upload / push seluruh isi folder ini ke branch `main`.
3. Repo → Settings → Pages → Source: `Deploy from a branch` → Branch: `main` / `(root)` → Save.
4. Tunggu ±1–2 menit; situs live di `https://mkholilhidayatullah.github.io/kepoyuk/`.
5. Sesuaikan domain di `sitemap.xml` dan `robots.txt` bila nama repo/akun berbeda, lalu daftarkan sitemap di Google Search Console.
6. Ganti nomor WhatsApp resmi di `pages/kontak.html` sebelum publikasi.

## Checklist pengujian

- [ ] Homepage tampil benar di HP Android (Chrome) dan desktop
- [ ] Semua 10 kuis bisa dimainkan sampai hasil muncul
- [ ] Progress bar bergerak; skor menghasilkan hasil yang masuk akal & bervariasi
- [ ] Download Hasil mengunduh PNG yang terbaca (nama hasil + deskripsi)
- [ ] Tombol WhatsApp membuka WA dengan teks hasil terisi
- [ ] Pencarian menemukan kuis; filter kategori menyaring dengan benar
- [ ] Semua tautan footer (Tentang/Kontak/Privasi/Disclaimer/Sitemap) terbuka
- [ ] `main.html` tanpa `?id=` / id salah menampilkan pesan ramah, bukan halaman kosong
- [ ] Footer menampilkan kredit **by: Ky.id**
- [ ] Tidak ada error di Console browser

## Rencana versi berikutnya

- Halaman detail per kuis dengan URL bersih (satu HTML per kuis) untuk SEO yang lebih kuat
- Kuis mingguan baru + kategori Zodiak & Film
- Kartu hasil dengan foto/emoji pilihan pengguna
- Statistik lokal kuis paling sering dimainkan (tetap tanpa server)
- Pengajuan Google AdSense setelah trafik & konten memenuhi kebijakan
- Domain kustom + logo/ilustrasi karakter orisinal final

© 2026 KepoYuk — by Ky.id
