// ============================================================================
// KepoYuk — Konfigurasi layanan eksternal (Supabase + Cloudflare Turnstile)
// ============================================================================
// PENTING UNTUK AGEN UTAMA / PENGELOLA:
// Isi ketiga nilai di bawah ini SETELAH akun Supabase dan widget Turnstile
// dibuat (ikuti langkah-langkah di INTEGRATION-NOTES.md):
//
//   SUPABASE_URL        : URL proyek Supabase,
//                         contoh "https://abcdefgh.supabase.co"
//                         (Supabase Dashboard → Settings → API → Project URL)
//   SUPABASE_ANON_KEY   : kunci "anon public" dari halaman yang sama.
//                         Kunci ini MEMANG dirancang untuk tampil di browser
//                         (keamanan data dijaga Row Level Security), tapi
//                         JANGAN PERNAH menaruh "service_role key" di sini —
//                         kunci service_role bersifat rahasia penuh.
//   TURNSTILE_SITE_KEY  : site key widget Cloudflare Turnstile untuk domain
//                         kepoyuk.pages.dev (Cloudflare Dashboard → Turnstile).
//
// Selama nilai-nilai ini masih kosong (""), situs berjalan persis seperti
// sekarang: mode TAMU saja — tombol login tidak ditampilkan, papan skor
// global menampilkan catatan "segera hadir", dan widget Turnstile tidak
// dirender. Tidak ada error.
// ============================================================================
window.KEPOYUK_CONFIG = {
  SUPABASE_URL: "https://lfmxpqqnltxktwoofpbc.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxmbXhwcXFubHR4a3R3b29mcGJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NjUwNTcsImV4cCI6MjExMjM0MTA1N30.rlT3_BmBBwvDUMh9_efWgiW7cLem0jD3RW0MBYuYyT0",
  TURNSTILE_SITE_KEY: ""
};
