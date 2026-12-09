# SUBMIT PREP — ShipWrapped (Netlify Unwrapped, Track 2)

- **Deadline submit:** Mon 15 Dec 2026 14:59 WIB (14 Dec 23:59 PT)
- **Target submit:** Sat 13 Dec 2026 (≥24 jam sebelum deadline — buffer untuk 422/409)
- **Submit oleh:** Ivan (butuh sign-in Netlify — Suneo TIDAK bisa submit; form di
  https://www.netlify.com/unwrapped/submit)
- **Status build:** QC Round 1 CLEAN (9 Dec), shadow judge 77% SUBMIT.
  Belum bisa submit: butuh live Netlify URL (langkah Ivan #2–#3).

## Checklist bertahap (hackathon-submit-checklist)

### T-72j — Fri 12 Dec 2026 14:59 WIB: KEMASAN SELESAI (hard gate)

- [ ] **Video demo SUDAH direkam** — file ADA di disk, durasi <3 menit, frame pertama
      = produk jalan (demo story, bukan slide judul). Rekam dari build lokal
      terverifikasi; rekam ulang dari live URL kalau deploy sudah terjadi.
      Skrip 1 halaman: problem (year-in-review butuh export/OAuth) → before
      (tabel statistik membosankan) → trigger (ketik username) → aha (cerita +
      roast toggle) → close (share). Lokasi file: `video-demo/shipwrapped-demo.mp4`.
- [ ] **README final** — tanpa penanda basi, lisensi MIT, setup dari nol.
      Bukti: `README.md` (sudah final 9 Dec; update live URL setelah deploy).
- [ ] **Live URL HTTP 200** — butuh deploy Ivan (langkah #2–#3 di bawah).
      Target deploy: Thu 11 Dec. Verifikasi dari VM + dari luar.
- [ ] **Screenshot** — desktop + 360px dari produk terverifikasi (sudah ada di
      `verify-2026-12-09/`; ambil ulang dari live URL setelah deploy) + screenshot
      pemakaian primitif (Function code + response `meta.primitive`) untuk kolom
      "how does your app use the primitive".
- [ ] Kalau satu artefak belum ada di T-72j → ESKALASI hari itu juga (potong scope
      atau laporkan ke Ivan sebagai risiko). Jangan tunggu T-48j.

### T-48j — Sat 13 Dec 2026 14:59 WIB: CHECKLIST VERIFIKASI

- [ ] Live URL HTTP 200 (VM + luar) — URL yang SAMA dengan yang akan di-submit.
- [ ] Repo publik — README bersih + lisensi + setup dari nol; HEAD commit = code
      yang terverifikasi (catat hash).
- [ ] Video demo sudah direkam di T-72j — verifikasi file + durasi + frame pertama.
- [ ] Semua langkah Ivan terdaftar dengan tenggat ≥24 jam sebelum deadline
      (`ivan-steps.json`) — tidak menumpuk di hari-H.
- [ ] Shadow judge sudah jalan SEBELUM submit — `SHADOW-JUDGE.md` 77% SUBMIT.
- [ ] **QC Round 2 atas LIVE URL** — browser check penuh atas URL live (bukan
      localhost); badge harus "AI story · <model>" (bukan "Preview narrative").
      Hasil: `verify-2026-12-13/` + `verify-result.json` CLEAN. Tanpa ini, JANGAN submit.
- [ ] "Apa yang live vs apa yang mocked" tertulis eksplisit di submission:
      live = GitHub public API + Netlify AI Gateway (setelah deploy); demo snapshot
      = data publik asli (label jelas di UI); template narrative HANYA muncul kalau
      gateway belum aktif (berlabel "Preview narrative").
- [ ] Deskripsi submission (Inggris) sudah dibingkai ke kriteria juri —
      lihat `DRAFT-SUBMISSION.md`.

### T-24j — Sun 14 Dec 2026 14:59 WIB: LANGKAH IVAN SELESAI

- [ ] Semua langkah di `ivan-steps.json` berstatus done=true DAN due-nya ≥24 jam
      sebelum deadline. Satu langkah belum selesai = submit DITAHAN.
- [ ] Klaim "langkah Ivan selesai" diverifikasi di destinasi (live URL dibuka,
      form submit terkonfirmasi) — bukan dari klaim di chat.

### Submit — target Sat 13 Dec 2026

- [ ] Submit dilakukan Ivan di https://www.netlify.com/unwrapped/submit
      (live URL + Track 2 + Year in Review + Netlify AI Gateway + team slug +
      deskripsi satu baris + "how the app uses the primitive" + screenshot).
- [ ] Konfirmasi "Thanks for your submission" diterima + screenshot disimpan.
- [ ] **JANGAN deploy baru setelah deadline** (15 Des 14:59 WIB) sampai pemenang
      diumumkan (18 Des).

## Langkah Ivan (detail — masing-masing ≥24 jam sebelum deadline)

### #1 — Push repo ke GitHub (publik). Due: Thu 11 Dec 2026.
1. Buat repo publik baru di GitHub (akun Ipan8), nama `shipwrapped`.
2. Push isi `~/workspace/netlify-unwrapped/` (tanpa `node_modules/`, tanpa
   `verify-tmp/`) ke repo itu. File `.gitignore` sudah disiapkan? — BELUM;
   Suneo akan buat sebelum penyerahan (lihat catatan di bawah).
   Perintah (dari laptop/HP Ivan atau Termius):
   `git init && git add . && git commit -m "ShipWrapped — Netlify Unwrapped Track 2" && git remote add origin https://github.com/Ipan8/shipwrapped.git && git push -u origin main`
3. Pastikan repo publik dan README tampil.

### #2 — Import ke Netlify + deploy pertama. Due: Thu 11 Dec 2026.
1. Login Netlify (akun Ivan — buat dulu kalau belum ada; gratis).
2. **Add new site → Import an existing project → GitHub → pilih `Ipan8/shipwrapped`.**
   (Alternatif: drag-and-drop folder ke Netlify Drop — hasil sama.)
3. Deploy. Deploy produksi PERTAMA ini yang mengaktifkan AI Gateway.
4. Catat live URL (mis. `https://shipwrapped.netlify.app`) + team slug
   (dari URL dashboard: `app.netlify.com/teams/<slug>`).

### #3 — Aktifkan + verifikasi AI Gateway. Due: Fri 12 Dec 2026.
1. Di dashboard Netlify: **AI → pastikan AI Gateway aktif** (free credit-based
   plan sudah cukup; tidak perlu beli apa pun).
2. Buka live URL → klik "See the instant demo" → pastikan badge tertulis
   **"AI story · <model>"** (BUKAN "Preview narrative").
3. Coba satu username asli (mis. `torvalds`) → pastikan story muncul.
4. Kalau badge masih "Preview narrative": gateway belum aktif — tunggu deploy
   selesai / cek menu AI di dashboard, JANGAN submit dulu; kabari Suneo.

### #4 — Submit form. Due: Sat 13 Dec 2026.
1. Buka https://www.netlify.com/unwrapped/submit (sign-in Netlify).
2. Isi dari `DRAFT-SUBMISSION.md` (nama, email, app name, one-liner, Track 2,
   Year in Review, Netlify AI Gateway, live URL, team slug, cara app memakai
   primitive + screenshot).
3. Simpan screenshot halaman "Thanks for your submission".

### #5 — (Hanya kalau menang) Verifikasi pemenang. Setelah 18 Des 2026.
- Balas email Netlify ≤10 hari kerja + isi W-8BEN (non-US) + data verifikasi.
  Cash dibayar ~60 hari setelah verifikasi via rewards platform.

## Risiko yang masih terbuka (jujur)

1. **Gateway belum terbukti live** — baru stub yang terverifikasi. QC Round 2 di
   live URL adalah gerbang mutlak sebelum submit.
2. **Model `gpt-5-mini` mungkin tidak ada di katalog gateway saat deploy** —
   code punya fallback `gpt-4.1-mini`; kalau keduanya tidak ada, tampil template
   berlabel (app tetap jalan, skor primitive jatuh).
3. **GitHub API rate limit 60/jam/IP** — demo snapshot selalu tersedia sebagai
   cadangan; juri tidak akan pernah melihat halaman kosong.
4. **Field Track 2 tidak diketahui** (Track 1 = 97 apps) — peluang kasar 4–6%
   untuk 9 tempat berbayar.
