# SHADOW JUDGE — ShipWrapped (Netlify Unwrapped, Track 2)

- **Tanggal:** 9 Dec 2026
- **Juri bayangan:** dinilai sebagai juri Netlify (CEO + CPO), bukan sebagai author.
- **Kriteria resmi (bobot sama):** creativity / use of primitive / polish.
- **Ambang:** ≥60% SUBMIT. **Hasil: 77% — SUBMIT.**
- **Yang dinilai:** build lokal terverifikasi (`verify-2026-12-09/`, QC CLEAN) + code.
  Live Netlify URL dan gateway asli belum ada (butuh deploy Ivan) — dicatat sebagai
  risiko di bawah, bukan sebagai nilai yang dikarang.

## Skor per kriteria

| Kriteria (bobot sama) | Skor | Alasan |
|---|---|---|
| **Creativity** — how original and delightful the idea and its execution are, and how well the app fits its theme | **78/100** | "Wrapped for developers" adalah ide yang langsung dikenali dan sangat cocok dengan tema Year in Review + nama hackathon "Unwrapped" itu sendiri. Nol-friksi (username publik saja, tanpa OAuth/login) adalah keputusan produk yang cerdas — juri bisa mengetik namanya sendiri dan merasakan produknya dalam 20 detik. Roast/Celebrate toggle adalah detail yang memorable. Pengurangan: year-in-review adalah tema yang jelas dan akan ramai; ide intinya bukan baru (Spotify Wrapped ada sejak 2016) — kebaruan ada di eksekusi, bukan di konsep. |
| **Use of the Netlify primitive** — how meaningfully and effectively the app uses its track's featured primitive | **72/100** | AI Gateway adalah core, bukan tempelan: tanpa LLM, app ini hanya tabel statistik; narasi, awards, dan roast adalah produknya. Implementasi mengikuti pola yang didokumentasikan (bare SDK `new OpenAI()`, Function-only, tanpa key di browser) dan response membawa `meta.primitive: netlify-ai-gateway`. Fallback template jujur berlabel (tidak berpura-pura AI). Pengurangan: gateway asli BELUM terbukti live — baru stub OpenAI-compatible yang terverifikasi; aktivasi butuh production deploy. Satu primitif dipakai dalam-dalam (bagus), tapi hanya satu (tidak ada Database — keputusan scope yang disengaja, lihat STRATEGY.md §5). |
| **Polish** — design, usability, and how reliably the app works | **80/100** | Desain bersih dan konsisten (satu aksen amber, tanpa gradien AI-slop), mobile-first (360px tanpa overflow), 0 console/page error, 0 failed request, demo instan selalu jalan, copy Inggris tajam, semua angka nyata dan terverifikasi. Pengurangan: kartu story di desktop menyisakan ruang kosong (min-height 420px); teks cerita stub masih generik (gateway asli diharapkan lebih hidup — belum terbukti); avatar sempat kosong sepersekian detik saat load lambat (sudah ada fallback inisial). |
| **TOTAL (rata-rata, bobot sama)** | **77/100** | **SUBMIT** |

## Temuan per kriteria (yang harus diperbaiki sebelum submit)

1. **Creativity — buktikan keunikan di lapangan:** tidak ada yang bisa dilakukan di code
   selain memastikan roast toggle dan demo instan benar-benar menonjol di 30 detik pertama.
   Pastikan deskripsi submission menyebut "no login, no OAuth, any public username" —
   itu pembedanya.
2. **Use of primitive — BUKTIKAN LIVE:** ini satu-satunya risiko besar. Setelah Ivan
   deploy, jalankan QC round 2 atas live URL dan pastikan badge "AI story · <model>"
   muncul (bukan "Preview narrative"). Screenshot response `meta.primitive` untuk
   kolom "how does your app use the primitive" di form submit. Kalau gateway tidak
   aktif setelah deploy, itu harus ketahuan SEBELUM submit, bukan sesudah.
3. **Polish — video demo:** rekam video demo sebelum T-72j (12 Des 14:59 WIB),
   frame pertama = produk jalan (demo story), durasi <3 menit. Video adalah bukti
   polish yang dilihat juri di showcase.

## Yang TIDAK dinilai (di luar kendali build ini)

- Jumlah field Track 2 (showcase Track 1 = 97 apps; Track 2 diperkirakan seukuran itu).
- Selera pribadi juri terhadap roast vs celebrate.
- Apakah model gateway `gpt-5-mini` tersedia di katalog saat deploy (code punya
  fallback `gpt-4.1-mini`; kalau keduanya tidak ada, fallback template berlabel
  yang tampil — app tetap jalan, tapi skor primitive jatuh).

## Kesimpulan

77% — di atas ambang 60%. **SUBMIT** setelah QC round 2 di live URL + video demo
selesai. Tanpa live URL, entry ini belum bisa dikirim — itu bukan penolakan konsep,
itu prasyarat deploy.
