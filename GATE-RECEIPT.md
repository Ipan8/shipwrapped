# GATE RECEIPT — Netlify Unwrapped, Track 2 (Year in Review)

- **Tanggal gate:** 9 Des 2026 ~15:30 WIB (deadline submit 15 Des 2026 14:59 WIB; sisa ~5 hari).
- **Status:** GATE LULUS — build boleh dimulai. File strategi: `STRATEGY.md` (ditulis bersamaan, sebelum satu baris kode).

## 1. Aturan + kriteria juri (dibaca dari sumber LIVE, 9 Des 2026)

- Sumber: https://www.netlify.com/unwrapped/rules/ (dibaca penuh, 389 baris, crawl 9 Des 08:00 UTC) dan https://www.netlify.com/unwrapped/ (crawl 9 Des 08:04 UTC). Ringkasan screen: `~/workspace/bounty-screen-20261209-shelley-hackathons/SCREEN-REPORT.md` §11.
- Track 2: 8–14 Des 2026, tema **work tools atau year in review**, primitive wajib **Netlify AI Gateway ATAU Netlify Database** sebagai core feature (bukan tempelan).
- App harus baru (dibuat ≥1 Des 2026), deploy di Netlify, publik + gratis dipakai s.d. 31 Des 2026, tanpa login — atau sertakan test credentials.
- Submit: sign in Netlify di https://www.netlify.com/unwrapped/submit — live site URL, track, theme, primitive, Netlify team slug, nama + email, deskripsi satu baris, "how does your app use the primitive?" (+ screenshot/Loom opsional), code repo URL opsional. Bahasa Inggris.
- Deadline: **14 Des 23:59 PT = 15 Des 2026 14:59 WIB**. Dinilai dari last production deploy sebelum deadline; JANGAN deploy baru setelah deadline sampai pemenang diumumkan.
- Juri: CEO Matt Biilmann + CPO Wade Wegner (SVP Product — catatan: halaman utama menyebut Wade Wegner SVP of Product; rules menyebut CPO). Kriteria bobot sama: **creativity / use of primitive / polish**. Pass/fail dulu: cocok tema, pakai primitive secara bermakna, patuh rules.
- Hadiah cash total $10.000: grand 1st $3.000 / 2nd $1.500 / 3rd $1.000; tiap track top 3: $1.000 / $750 / $500 (+ credits). 9 tempat berbayar. Pemenang 18 Des livestream. Cash via rewards platform ~60 hari setelah verifikasi; non-US isi W-8BEN; pajak US s.d. 30% bisa dipotong.
- Eligibility: solo atau tim s.d. 2 orang, 18+. Indonesia TIDAK ada di daftar larangan → eligible. Free plan cukup; AI-assisted dihitung karya sendiri; template/starter boleh.
- Satu app per tema, maks. 2 app per track, 4 total.

## 2. Riset pemenang / kompetitor (dengan angka)

- **Showcase Track 1 (live, 9 Des 2026): 97 apps** sudah tampil di https://www.netlify.com/unwrapped/showcase/ — field Track 1 saja sudah 97 entri; Track 2 kemungkinan seukuran itu (total field diperkirakan 150–250 app; 9 tempat berbayar → peluang kasar 4–6%).
- **Pola Track 1 (dari showcase):** mayoritas GAME pesta liburan dan gifting — Santa Snowball Fight, Sleighjack (white-elephant party game), Sleigh Sketch (drawing-guessing), Gift Swap, Yuletide Heist, YOINK!, Gift Drop, Unwrap It, The Big Unwrap, Wishlist Unwrap. Gifting: GiftLoop (AI agent bikin kartu + gift card), Unwrap (Agent Runner bikin game sebagai hadiah). Beberapa author submit 2 app (Dion Thornton ×2, Mohamad Syakur ×2).
- **Pelajaran pola:** (a) entri yang menonjol = satu ide tunggal, langsung bisa dipakai/dimainkan, tanpa login; (b) game mendominasi Track 1 — Track 2 (work tools / year in review) adalah register berbeda: utilitas + narasi, bukan game; (c) entri AI-agent generik ("AI builds X") sudah ramai — pembeda harus di eksekusi dan rasa, bukan di kata "AI".
- **Pola pemenang hackathon umum (dari skill winner-pattern-research + histori Ivan):** juri menghukum klaim yang tidak terverifikasi; live deployment + clean source lebih berat dari mockup; kemasan (video/demo) = 15–20% skor; entri yang juri bisa coba dalam 30 detik tanpa signup selalu menang atas entri yang butuh setup.
- **Referensi format "Wrapped":** Spotify Wrapped — story cards vertikal, progress bar, satu stat besar per kartu, tone personal ("kamu"), shareable. Format ini terbukti viral tiap Desember dan langsung dikenali juri tanpa penjelasan.

## 3. Primitive — cara kerja (diverifikasi dari docs, 9 Des 2026)

- **Netlify AI Gateway** (dipilih; Database dipertimbangkan lalu ditolak — lihat STRATEGY.md §5):
  - Panggilan HANYA dari Netlify Function / Edge Function, TIDAK bisa dari browser. SDK provider resmi di-instantiate tanpa argumen (`new OpenAI()`); Netlify meng-inject `OPENAI_API_KEY` + `OPENAI_BASE_URL` saat runtime.
  - Gateway aktif HANYA setelah ≥1 production deploy. Credit-metered: $1 pemakaian = 180 credits; rate limit per menit per plan. Timeout sinkron 60 detik. Hanya provider Zero Data Retention.
  - Free plan (credit-based) cukup; tidak perlu beli apa pun.
  - Sumber: https://www.netlify.com/knowledge-base/how-to-call-openai-claude-or-gemini-without-api-keys/ + skill `netlify-ai-gateway` (Netlify).
- **Konsekuensi arsitektur:** app = static site + `netlify/functions/generate.js` (OpenAI SDK). Browser fetch GitHub public API langsung (CORS aktif, rate limit per IP pengunjung), kirim stats agregat ke `/api/generate`, Function panggil gateway, kembalikan JSON narasi. Tanpa akun Netlify, gateway TIDAK bisa diverifikasi live — verifikasi lokal pakai stub server OpenAI-compatible (lihat STRATEGY.md §7).

## 4. Konsep yang dipilih

- **ShipWrapped — "Your 2026 in code, unwrapped."** Ketik username GitHub publik → AI Gateway menulis year-in-review sebagai story cards gaya Wrapped (narasi + awards + roast/celebrate toggle). Tanpa login, tanpa signup, gratis, hasil dalam ~20 detik.
- Alasan pilih (bukan asumsi): tema "Unwrapped" adalah permainan kata year-in-review itu sendiri; Desember = musim Wrapped; juri Netlify adalah builder — mereka bisa mengetik username sendiri dan langsung merasakan produknya; AI Gateway adalah core (tanpa LLM, app ini hanya tabel statistik).

## 5. Twist / differentiator

1. **Nol friksi:** semua "wrapped" lain butuh OAuth / export data / login. ShipWrapped bekerja dari username publik saja — juri mengetik namanya sendiri, 20 detik kemudian membaca cerita tentang dirinya.
2. **Narasi, bukan dashboard:** outputnya cerita (story cards), bukan grafik. LLM menulis, memberi award, dan me-roast dengan sopan — itu yang diingat juri, bukan bar chart.
3. **Roast / Celebrate toggle:** satu klik mengubah tone seluruh narasi. Fitur kecil, sangat memorable, dan menunjukkan gateway dipakai secara kreatif (bukan satu prompt tempelan).
4. **Demo instan anti-gagal:** tombol demo memakai snapshot data publik asli yang dibundel — juri selalu melihat produk jalan walau GitHub API sedang rate-limit.

## 6. Kelemahan yang diantisipasi + cara menutupnya

| # | Kelemahan | Cara menutup |
|---|-----------|--------------|
| 1 | GitHub API tanpa auth: 60 req/jam/IP. Kalau juri ramai-ramai membuka, bisa rate-limit. | Fetch dari browser (limit per IP pengunjung, bukan server); hanya 2–3 call per generate; cache hasil per username di session; demo snapshot selalu tersedia; pesan error jelas + tombol demo. |
| 2 | Gateway baru aktif setelah production deploy; Suneo tidak punya akun Netlify → tidak bisa verifikasi live sebelum Ivan deploy. | Function diuji lokal lawan stub OpenAI-compatible (protokol sama, response sama); code path gateway = SDK resmi tanpa argumen (cara yang didokumentasikan); instruksi deploy + aktivasi ditulis eksplisit untuk Ivan; fallback template-narasi berlabel jelas kalau gateway belum aktif, supaya app tidak pernah blank. |
| 3 | Latensi LLM (bisa 10–30 dtk) + timeout 60 dtk. | Model kecil/cepat, prompt pendek, output JSON ringkas; loading state dengan langkah yang terlihat (fetch → hitung → tulis cerita); streaming dipertimbangkan kalau waktu cukup, bukan wajib. |
| 4 | Banyak entri year-in-review di Track 2 (tema jelas + mudah). | Pembeda twist §5 (nol friksi + narasi + roast toggle + demo instan); polish mobile-first (juri buka dari HP/laptop); copy Inggris yang tajam. |
| 5 | Data hanya publik — aktivitas privat tidak terlihat; narasi bisa terasa "tipis" untuk user sepi. | Copy jujur di UI ("based on your public activity"); LLM diinstruksikan tidak mengarang angka; untuk profil sepi, awards/fokus beralih ke konsistensi/awal perjalanan, bukan volume. |
| 6 | Deploy + submit butuh akun + langkah Ivan (Netlify account, import repo, submit form). | Semua langkah Ivan ditulis bertanggal di `SUBMIT-PREP.md` (T-72j/T-48j/T-24j); app dibuat deploy-ready (netlify.toml + README + repo lokal rapi) supaya langkah Ivan tinggal klik; Suneo TIDAK bikin akun atas nama Ivan. |

## 7. Kemasan (submit-checklist Tahap 0)

- **Video demo:** direkam paling lambat T-72j = 12 Des 2026 14:59 WIB (dari build lokal terverifikasi; rekam ulang dari live URL kalau deploy sudah terjadi). Durasi <3 menit, frame pertama = produk jalan.
- **README final:** tanpa penanda basi, lisensi, setup dari nol, di repo.
- **Live URL HTTP 200:** butuh deploy Ivan — target deploy 11 Des 2026 (lihat SUBMIT-PREP.md).
- **Screenshot:** desktop + 360px dari produk terverifikasi (untuk form submit "how does your app use the primitive" + bukti gateway).
- **Langkah Ivan:** deploy Netlify (buat akun/import repo) + submit form — masing-masing bertanggal ≥24 jam sebelum deadline di `SUBMIT-PREP.md` + `ivan-steps.json`.

## 8. Jadwal kerja (relatif ke deadline 15 Des 14:59 WIB)

- 9 Des sore: GATE + STRATEGY → build v1.
- 10 Des: build selesai → QC round 1 → shadow judge → perbaikan.
- 11 Des: QC clean pass + submit-prep selesai → serahkan ke Ivan untuk deploy (target deploy 11 Des).
- 12 Des 14:59 WIB (T-72j): kemasan selesai (video + README + screenshot).
- 13 Des: verifikasi live URL (kalau sudah deploy) + QC ulang atas live URL.
- 14 Des 14:59 WIB (T-24j): semua langkah Ivan selesai; submit dilakukan (target: 13 Des, ≥24 jam sebelum deadline).
- 15 Des 14:59 WIB: deadline. JANGAN deploy baru setelah ini.

---
*Gate receipt ditulis 9 Des 2026 ~15:30 WIB, SEBELUM satu baris kode. Rules dibaca live; angka showcase (97 apps) dari sumber live.*
