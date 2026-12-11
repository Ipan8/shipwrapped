# SUBMIT PREP — ShipWrapped (Netlify Unwrapped, Track 2)

- **Deadline submit:** Mon 15 Dec 2026 14:59 WIB (14 Dec 23:59 PT)
- **Target submit:** Sat 13 Dec 2026 (≥24 jam sebelum deadline — buffer untuk 422/409)
- **Submit oleh:** Ivan (butuh sign-in Netlify — Suneo TIDAK bisa submit; form di
  https://www.netlify.com/unwrapped/submit)
- **Status 11 Des 2026 ~13:55 WIB:** QC Round 2 CLEAN atas LIVE URL (22/22,
  `verify-2026-12-11/verify-result.json`); video demo selesai 56 detik
  (`video-demo/shipwrapped-demo.mp4`); shadow judge 77% SUBMIT (9 Des).
  Yang tersisa HANYA langkah Ivan: push README (1 baris), review video,
  upload video ke YouTube (unlisted), isi team slug, submit form.

## PRE-SUBMIT GATE — kriteria juri dibaca live 11 Des 2026

Sumber: https://www.netlify.com/unwrapped/rules/ (dibaca 11 Des 2026 ~13:48 WIB,
crawled <1 menit sebelum dibaca). Section 7: pass/fail dulu (tema, primitive,
kepatuhan aturan), lalu CEO Matt Biilmann + CPO Wade Wegner menilai 3 kriteria
**berbobot sama**: Creativity, Use of the Netlify primitive, Polish.
Tie-break: Creativity → primitive → polish.

| Kriteria (bobot sama) | Pemetaan ShipWrapped | Bukti |
|---|---|---|
| **Creativity** — orisinal & delightful, cocok tema | "Wrapped" untuk musik ada tiap Desember; untuk code tidak pernah ada. ShipWrapped = year in review untuk builder: ketik username GitHub publik → cerita Wrapped-style. Tanpa login/OAuth/export — dua hal yang "wrapped" lain minta, ini justru dihapus. Toggle Roast/Celebrate menulis ulang seluruh cerita dengan suara berbeda. Demo instan (data publik asli) bikin app selalu jalan. | Live URL; video segmen 1–2; `DRAFT-SUBMISSION.md` §Creativity |
| **Use of the Netlify primitive** — AI Gateway dipakai secara bermakna untuk fitur inti | Gateway = produknya, bukan badge: Function `netlify/functions/generate.js` memanggil gateway (OpenAI SDK bare, `new OpenAI()`, key di-inject Netlify) dan LLM menulis headline, intro, 5–6 kartu, 3 awards, share text. Tanpa gateway app cuma tabel statistik. Response membawa `meta: { primitive: "netlify-ai-gateway" }`; UI menampilkan badge "AI story · gpt-4.1-mini" saat gateway live. Kalau gateway tidak tersedia, fallback template berlabel "Preview narrative" — tidak pernah memalsukan jawaban AI. | Live: POST /api/generate celebrate → ai:true, gpt-4.1-mini, 6 cards, 3 awards, meta live (11 Des); roast → ai:true, 5 cards. Screenshot Function response ada di `verify-2026-12-09/` (lokal) + hasil curl live di `verify-2026-12-11/notes.md` |
| **Polish** — desain, usability, reliabilitas | Story card mobile-first + progress segment, navigasi keyboard/tap, count-up stat, share slide. 0 console error, 0 page error, 0 failed request di QC Round 2 live. Semua angka = data GitHub publik asli (LLM diinstruksikan hanya pakai angka yang diberikan). Tanpa login, gratis, tidak ada data yang disimpan. | `verify-2026-12-11/verify-result.json` CLEAN 22/22 + 8 screenshot (desktop + 360px) |

**Eligibility check (Section 2–4, dibaca live 11 Des):**
- Track 2: 8–14 Des 2026 PT ✓ (submit 13 Des WIB masih dalam window).
- App baru, dibuat ≥1 Des 2026 ✓ (dibangun 9 Des).
- Primitive Track 2 = AI Gateway atau Database; dipakai untuk fitur inti ✓.
- Deploy di Netlify, publik, gratis s.d. 31 Des 2026, tanpa login ✓
  (https://shipwrapped-4e5d.netlify.app/).
- Solo, 18+, Indonesia TIDAK ada di daftar negara yang dikecualikan ✓
  (Belarus, Brazil, China, Crimea, Cuba, Donetsk, Hong Kong, Iran, Korea Utara,
  Luhansk, Quebec, Rusia, Suriah, Venezuela — Indonesia tidak disebut).
- Satu app per tema ✓. Entries dalam bahasa Inggris ✓.
- **PENTING — Section 6:** jangan publish deploy produksi baru SETELAH
  deadline sampai pemenang diumumkan (18 Des). Push README (langkah Ivan #1b)
  HARUS sebelum 15 Des 14:59 WIB — push itu memicu redeploy otomatis.
  Setelah submit/deadline: jangan sentuh repo/deploy.
- Hadiah Track 2 top 3: $1,000 / $750 / $500 cash + credits; grand prize
  lintas track $3,000 / $1,500 / $1,000; total cash $10,000. Pemenang
  diumumkan 18 Des; verifikasi ≤10 hari kerja (W-8BEN untuk non-US);
  cash ~60 hari setelah verifikasi; pajak US sampai 30% bisa dipotong
  untuk non-US kecuali ada treaty.

## Checklist bertahap (hackathon-submit-checklist)

### T-72j — Fri 12 Dec 2026 14:59 WIB: KEMASAN SELESAI (hard gate)

- [x] **Video demo SUDAH direkam** — `video-demo/shipwrapped-demo.mp4`
      (56.8 dtk, 1920x1080, VO Gemini TTS Kore, subtitle Inggris burned-in
      = VO persis, frame pertama = produk jalan). Bukti QC video:
      `video-demo/notes.md`. **Sisa: Ivan review + upload YouTube unlisted.**
- [x] **README final** — `README.md` sudah final; live URL diisi 11 Des
      (diff vs remote = persis 1 baris). **Sisa: push ke GitHub (Ivan #1b) —
      wajib sebelum deadline, karena push memicu redeploy.**
- [x] **Live URL HTTP 200** — https://shipwrapped-4e5d.netlify.app/ (200 via
      forwarder :18082; curl langsung gagal dari egress VM, bukan dari situsnya).
- [x] **Screenshot** — desktop + 360px dari LIVE URL di `verify-2026-12-11/`
      (01–08) + screenshot pemakaian primitif (Function response
      `meta.primitive=netlify-ai-gateway`, status live — hasil curl 11 Des,
      di `verify-2026-12-11/notes.md`).
- [x] **QC Round 2 atas LIVE URL** — `verify-2026-12-11/verify-result.json`
      verdict **CLEAN**, 22/22 browser checks, 0 console/page error,
      0 failed request. (Rencana awal `verify-2026-12-13/` tidak dipakai —
      Round 2 sudah selesai 11 Des.)

### T-48j — Sat 13 Dec 2026 14:59 WIB: CHECKLIST VERIFIKASI

- [x] Live URL HTTP 200 (VM + luar) — URL yang SAMA dengan yang akan di-submit.
- [x] Repo publik — https://github.com/Ipan8/shipwrapped, HEAD
      `8025786df03c7a6315ae1f63570dc9c63756cc76` = code terverifikasi
      (6 file kunci sha256-identik dengan workdir, dicek 11 Des).
      README bersih setelah push langkah #1b.
- [x] Video demo sudah direkam di T-72j — verifikasi file + durasi + frame pertama
      (lihat `video-demo/notes.md`).
- [x] Semua langkah Ivan terdaftar dengan tenggat ≥24 jam sebelum deadline
      (`ivan-steps.json`) — #1b, #3b, #4, dan upload video, semua due 13 Des.
- [x] Shadow judge sudah jalan SEBELUM submit — `SHADOW-JUDGE.md` 77% SUBMIT.
- [x] "Apa yang live vs apa yang mocked" tertulis eksplisit di submission:
      live = GitHub public API + Netlify AI Gateway; demo snapshot = data publik
      asli (label jelas di UI); template narrative HANYA muncul kalau gateway
      belum aktif (berlabel "Preview narrative"). Lihat `DRAFT-SUBMISSION.md`.
- [x] Deskripsi submission (Inggris) sudah dibingkai ke kriteria juri —
      `DRAFT-SUBMISSION.md` + tabel pre-submit gate di atas.

### T-24j — Sun 14 Dec 2026 14:59 WIB: LANGKAH IVAN SELESAI

- [ ] Semua langkah di `ivan-steps.json` berstatus done=true DAN due-nya ≥24 jam
      sebelum deadline. Satu langkah belum selesai = submit DITAHAN.
- [ ] Klaim "langkah Ivan selesai" diverifikasi di destinasi (live URL dibuka,
      form submit terkonfirmasi) — bukan dari klaim di chat.

### Submit — target Sat 13 Dec 2026

- [ ] Submit dilakukan Ivan di https://www.netlify.com/unwrapped/submit
      (live URL + Track 2 + Year in Review + Netlify AI Gateway + team slug +
      deskripsi satu baris + "how the app uses the primitive" + screenshot +
      video link YouTube unlisted).
- [ ] Konfirmasi "Thanks for your submission" diterima + screenshot disimpan.
- [ ] **JANGAN deploy baru setelah deadline** (15 Des 14:59 WIB) sampai pemenang
      diumumkan (18 Des) — jangan push apa pun ke repo setelah 15 Des 14:59 WIB.

## Langkah Ivan (detail — masing-masing ≥24 jam sebelum deadline)

### #1 — Push repo ke GitHub (publik). DONE 9 Des 2026.
Repo https://github.com/Ipan8/shipwrapped, publik, 22 file,
commit `8025786df03c7a6315ae1f63570dc9c63756cc76`.

### #1b — Push perbaikan README (1 baris live URL). Due: Sat 13 Dec 2026.
File `README.md` di workdir sudah diperbaiki (baris Live site =
https://shipwrapped-4e5d.netlify.app/). Push dari laptop/HP Ivan atau Termius:
`git add README.md && git commit -m "README: add live URL" && git push origin main`.
**Wajib sebelum 15 Des 14:59 WIB** (push memicu redeploy; redeploy setelah
deadline dilarang Section 6). Verifikasi: buka
https://raw.githubusercontent.com/Ipan8/shipwrapped/main/README.md — harus
menampilkan live URL, bukan placeholder.

### #2 — Import ke Netlify + deploy pertama. DONE 9 Des 2026.
Live: https://shipwrapped-4e5d.netlify.app/ (main@8025786).

### #3 — Aktifkan + verifikasi AI Gateway. DONE 11 Des 2026.
Badge live "AI story · gpt-4.1-mini" (fallback; gpt-5-mini tidak ada di katalog
gateway). Diverifikasi ulang di QC Round 2 (celebrate + roast, keduanya ai:true).

### #3b — Review video demo + upload ke YouTube (unlisted). Due: Sat 13 Dec 2026.
1. Tonton `video-demo/shipwrapped-demo.mp4` (56 detik). Kalau ada yang mau
   diubah, kabari Suneo — jangan upload versi lain tanpa kabar.
2. Upload ke YouTube sebagai **unlisted**, judul "ShipWrapped — Your 2026 in
   code, unwrapped (Netlify Unwrapped demo)".
3. Salin link YouTube → isi ke `DRAFT-SUBMISSION.md` (bagian Video link) dan
   kabari Suneo supaya dicatat di `ivan-steps.json`.

### #4 — Submit form. Due: Sat 13 Dec 2026.
1. Buka https://www.netlify.com/unwrapped/submit (sign-in Netlify).
2. Isi dari `DRAFT-SUBMISSION.md` (nama, email, app name, one-liner, Track 2,
   Year in Review, Netlify AI Gateway, live URL, team slug, cara app memakai
   primitive + screenshot + video link).
3. Team slug: dari URL dashboard `app.netlify.com/teams/<slug>` (team
   "Garasi Gerobak" — slug-nya Ivan yang tahu).
4. Simpan screenshot halaman "Thanks for your submission".

### #5 — (Hanya kalau menang) Verifikasi pemenang. Setelah 18 Des 2026.
- Balas email Netlify ≤10 hari kerja + isi W-8BEN (non-US) + data verifikasi.
  Cash dibayar ~60 hari setelah verifikasi via rewards platform.

## Risiko yang masih terbuka (jujur)

1. ~~Gateway belum terbukti live~~ — **TUTUP 11 Des:** gateway live,
   ai:true, model gpt-4.1-mini, celebrate + roast diverifikasi.
2. ~~Model `gpt-5-mini` mungkin tidak ada~~ — **TUTUP 11 Des:** memang tidak
   ada di katalog; fallback `gpt-4.1-mini` bekerja dan badge menampilkannya
   dengan jujur. Skor primitive tidak jatuh (gateway tetap yang menulis cerita).
3. **GitHub API rate limit 60/jam/IP** — demo snapshot selalu tersedia sebagai
   cadangan; juri tidak akan pernah melihat halaman kosong.
4. **Field Track 2 tidak diketahui** (Track 1 = 97 apps) — peluang kasar 4–6%
   untuk 9 tempat berbayar (3 grand + 3 per track × 2 track, tapi satu orang
   hanya bisa menang satu hadiah).
5. **Satu-satunya penahan sekarang adalah langkah Ivan** (#1b, #3b, #4) —
   semuanya due 13 Des, masih ≥24 jam sebelum deadline. Kalau satu langkah
   telat, submit tetap bisa jalan 14 Des (masih sebelum deadline 15 Des
   14:59 WIB) tapi tanpa buffer.

> UPDATE 11 Des (improvement pass): app ditingkatkan (data accuracy, share PNG/X/LinkedIn/deep-link, personality+recap, error handling, security headers), QC lokal CLEAN 29/29, video di-render ulang. Detail: IMPROVEMENT-REPORT.md. Push Ivan sekarang mencakup semua file tracked yang berubah; setelah deploy, QC ulang live (gateway+CSP) sebelum submit.
