# STRATEGY — ShipWrapped (Netlify Unwrapped, Track 2: Year in Review)

- **Hackathon:** Netlify Unwrapped, Track 2 (8–14 Des 2026)
- **Deadline submit:** 15 Des 2026 14:59 WIB (14 Des 23:59 PT)
- **Entrant:** Ivan (solo, Ipan8), Indonesia — eligible (bukan negara larangan)
- **Primitive:** Netlify AI Gateway (core feature)
- **Status strategi:** disetujui untuk build — gate receipt di `GATE-RECEIPT.md`

## 1. Konsep (satu kalimat)

**ShipWrapped — ketik username GitHub publik, AI menulis year-in-review 2026 kamu sebagai story cards gaya Wrapped — tanpa login, tanpa signup, gratis, ~20 detik.**

- Deskripsi satu baris (untuk form submit): "Type any GitHub username and AI turns a year of public code into a Wrapped-style story — stats, awards, and a roast or a celebration."
- Tema: Year in Review. Primitive: Netlify AI Gateway.

## 2. Kenapa konsep ini (bukan work tool)

- "Unwrapped" adalah permainan kata year-in-review; Desember adalah musim Wrapped; juri (CEO + CPO Netlify) adalah builder yang bisa mengetik username sendiri dan langsung merasakan produknya.
- Work tool generik (notes summarizer, standup writer) bersaing dengan ribuan SaaS; year-in-review adalah momen setahun sekali dan format story-card adalah pembeda visual yang langsung dikenali.
- Kekuatan Ivan: web app + GitHub API + narasi AI. Tanpa smart contract, tanpa modal, tanpa OAuth.

## 3. Produk — alur pengguna

1. Landing: judul besar, satu input username GitHub + tombol "Unwrap my year" + tombol "Try the demo" + 3 contoh username.
2. App fetch dari browser (langsung ke `api.github.com`, CORS aktif):
   - `GET /users/:u` → profil (nama, bio, akun sejak, followers, public_repos).
   - `GET /users/:u/repos?per_page=100&sort=updated` → repos (nama, bahasa, stars, forks, pushed_at, created_at, deskripsi).
   - Opsional: `GET /users/:u/events/public?per_page=30` → aktivitas terbaru (untuk rasa "masih aktif").
   - Agregasi client-side → stats JSON ringkas: total stars, total forks, top 5 bahasa (by bytes — perlu `languages_url` per repo; batasi ke 5 repo teratas supaya hemat call, atau hitung dari field `language` utama tiap repo — pilih yang kedua: 0 call tambahan, cukup akurat), repo paling berbintang, repo terbaru 2026, bulan tersibuk (dari pushed_at), umur akun, jumlah repo dibuat 2026.
3. `POST /api/generate` (Netlify Function) dengan `{ stats, tone }` → Function panggil Netlify AI Gateway (OpenAI SDK tanpa argumen) → kembalikan JSON: `{ title, intro, cards[5–6], awards[3], shareText }`.
   - Tone toggle: **Celebrate** / **Roast** — satu klik regenerate dengan tone berbeda.
4. Hasil: story cards vertikal (progress bar di atas, tap/klik next-prev, keyboard ←/→), tiap kartu: satu stat besar + satu-dua kalimat narasi. Kartu awards (3 badge). Kartu penutup: share text + tombol copy + Web Share API.
5. Demo instan: tombol demo memakai `demo-data.json` (snapshot stats publik asli, dibundel) — jalan walau GitHub API rate-limit / offline.
6. Tanpa login, tanpa penyimpanan data pengguna di server. Stats tidak dikirim ke mana pun kecuali ke Function sendiri untuk generate.

## 4. Arsitektur + stack

- **Frontend:** vanilla HTML/CSS/JS, satu page app (tanpa framework — build step nol, paling andal, deploy instan). File: `index.html`, `styles.css`, `app.js`, `demo-data.json`.
- **Backend:** `netlify/functions/generate.js` (Node, ESM) — OpenAI SDK (`openai` npm), `new OpenAI()` tanpa argumen (kredensial di-inject gateway saat runtime di Netlify). Model: `gpt-5-mini` (cepat + murah; fallback list di code: `gpt-5-mini` → `gpt-4.1-mini` — hanya model yang ada di katalog gateway; TIDAK hardcode daftar panjang).
- **Config:** `netlify.toml` (functions dir, redirect `/api/*` opsional — Functions modern pakai `export const config = { path: "/api/generate" }`).
- **AI Gateway adalah CORE:** tanpa LLM, app ini hanya tabel statistik. Narasi, awards, dan roast adalah produknya. Function juga mengembalikan `meta: { primitive: "netlify-ai-gateway", model }` supaya pemakaian primitif terlihat di response.
- **Fallback jujur:** kalau env gateway tidak ada (preview lokal / belum deploy produksi), Function mengembalikan narasi template deterministik dari stats + flag `ai: false` + UI menampilkan label "Preview narrative — deploy on Netlify to enable the AI story". App tidak pernah blank; tidak pernah berpura-pura AI padahal template.
- **Repo:** git lokal di workdir; push ke GitHub (Ipan8) adalah langkah Ivan (Suneo tidak bisa push — konektor GitHub tidak bisa create repo/push). Deploy Netlify (import repo / drag-and-drop) juga langkah Ivan — lihat `SUBMIT-PREP.md`.

## 5. Primitive yang dipertimbangkan lalu ditolak

- **Netlify Database (Neon Postgres):** dipertimbangkan untuk galeri publik review tersimpan + share link permanen. DITOLAK karena: (a) butuh `netlify db init` + CLI login (langkah Ivan ekstra); (b) dev DB hanya 7 hari, setelah itu wajib hubungkan akun Neon (langkah + akun ketiga); (c) nilai tambah (galeri) tidak sebanding dengan risiko gagal deploy dalam 5 hari. Satu primitif yang dalam > dua primitif yang setengah jalan. Dicatat di sini supaya keputusan ini tidak diulang.
- **Netlify Server / Agent Runners:** primitive Track 1, tidak eligible untuk Track 2.

## 6. Desain (app-ui-ux-best-practices — Convention Track)

- **Register (dari bukti):** produk utilitas yang menyenangkan — juri membukanya dari HP/laptop, harus langsung paham dalam 5 detik. Dial: Energy medium-playful, Finish polished, Density standard, Weight medium, Seriousness playful-tapi-bisa-dipercaya. BUKAN minimalis dingin, BUKAN poster berisik.
- **Arah visual:** "midnight unwrapped" — latar gelap solid (bukan gradien ungu-biru — dilarang skill), aksen amber/emas (nuansa hadiah dibuka), kartu story gelap dengan satu stat besar putih + aksen amber. Satu aksen saja (#F5A524 amber); tanpa gradien pelangi; tanpa ungu-biru.
- **Tipografi:** sistem font (Inter / system stack — tanpa webfont eksternal supaya load instan dan tidak bergantung jaringan); display besar untuk stat, body 16px+, kontras ≥4.5:1.
- **Mobile-first:** layout satu kolom, kartu story 9:16-ish di desktop (max-width 480px, di tengah) + grid di desktop untuk landing; semua kontrol ≥44px; screenshot verifikasi 360px wajib.
- **Motion:** transisi kartu 200–300ms ease-out; progress bar animasi; angka stat count-up; tanpa animasi yang menghambat (semua bisa dilewati dengan klik).
- **Anti-pattern yang dihindari:** gradien ungu-biru/pink-cyan, placeholder abu-abu, teks bahasa Indonesia di UI (semua UI + submission berbahasa Inggris), klaim tanpa bukti.

## 7. Verifikasi (rencana — sebelum QC formal)

- **Stub gateway lokal:** server HTTP kecil yang meniru endpoint OpenAI chat-completions (`POST /v1/chat/completions` → JSON canned yang valid) + `OPENAI_BASE_URL` diarahkan ke stub + `OPENAI_API_KEY=dummy`. Ini membuktikan Function memanggil protokol yang benar dan mem-parse response dengan benar — tanpa akun Netlify.
- **Dev server lokal:** `dev-server.mjs` — sajikan file statis + route `/api/generate` ke Function (import langsung). Jalankan + uji alur penuh via Playwright (Chromium sudah ada): landing → input demo → generate → kartu tampil → toggle roast → copy share.
- **GitHub live path:** uji dengan username asli kalau egress mengizinkan; kalau tidak, catat sebagai unverified dan andalkan demo path + code review fetch-nya.
- **Screenshot:** desktop 1280×800 + mobile 360×780, tiap state kunci (landing, loading, kartu 1, kartu awards, penutup).

## 8. QC (entry-quality-control)

- QC loop sampai **1 clean pass, 0 new findings**, bukti di `verify-<YYYY-MM-DD>/` (verify script + `verify-result.json` verdict CLEAN + screenshots bernomor + notes).
- Checklist §2 skill: smoke fungsional penuh (aksi nyata: generate demo + generate live kalau bisa), 0 console error / failed request / CORS, semua link live terverifikasi, angka di submission cocok dengan evidence, tanpa teks Indonesia di UI, evidence dir ada.
- **Catatan khusus:** clean pass lokal TIDAK mencakup live Netlify URL (belum ada sebelum Ivan deploy). Setelah Ivan deploy, jalankan **satu QC round lagi atas live URL** sebelum submit — dan clean pass itu yang menjadi bukti final.

## 9. Shadow judge (sebelum submit)

- File verdict di workdir (`SHADOW-JUDGE.md`): skor per kriteria juri resmi — creativity / use of primitive / polish (bobot sama) + ambang ≥60% submit. Penilaian sebagai juri (bukan sebagai author), dengan temuan per kriteria.
- Shadow judge BUKAN QC pass — keduanya jalan terpisah.

## 10. Kemasan (submit-checklist Tahap 0 — wajib ada di strategi)

- **Video demo:** direkam paling lambat **T-72j = 12 Des 2026 14:59 WIB** (dari build lokal terverifikasi; rekam ulang dari live URL kalau deploy sudah terjadi). Durasi <3 menit; frame pertama = produk jalan (bukan slide judul). Skrip 1 halaman: problem → before → trigger → aha → close.
- **README final:** tanpa penanda basi, lisensi MIT, setup dari nol (clone → npm install → netlify dev / dev-server), di repo.
- **Live URL HTTP 200:** butuh deploy Ivan — target **11 Des 2026** (lihat SUBMIT-PREP.md).
- **Screenshot:** desktop + 360px (landing, story card, awards) + screenshot pemakaian primitif (Function code + response `meta.primitive`) untuk kolom "how does your app use the primitive" di form submit.
- **Langkah Ivan (masing-masing bertanggal ≥24 jam sebelum deadline):** (1) buat akun Netlify / import repo + deploy → target 11 Des; (2) submit form di netlify.com/unwrapped/submit → target 13 Des (≥24 jam sebelum deadline). Detail + `ivan-steps.json` di `SUBMIT-PREP.md`.
- **Manifest:** `packaging-manifest.md` — satu baris per artefak (video, README, live URL, screenshot, tiap langkah Ivan) dengan `due | bukti | status`.

## 11. Kelemahan + mitigasi (ringkas — detail di GATE-RECEIPT.md §6)

1. GitHub rate limit 60/jam/IP → fetch browser-side, 2–3 call, cache, demo snapshot.
2. Gateway butuh production deploy → stub test lokal + fallback template berlabel + instruksi deploy eksplisit.
3. Latensi LLM → model kecil, prompt pendek, loading state jelas.
4. Banyak entri year-in-review → twist nol-friksi + narasi + roast toggle + polish mobile-first.
5. Data hanya publik → copy jujur, LLM dilarang mengarang angka.
6. Deploy/submit butuh Ivan → semua langkah bertanggal di SUBMIT-PREP.md; app deploy-ready.

## 12. Jadwal eksekusi

| Kapan | Apa |
|---|---|
| 9 Des sore | GATE + STRATEGI → build v1 (frontend + Function + stub + dev-server) |
| 10 Des | Verifikasi end-to-end + screenshot → QC round 1 → shadow judge → perbaikan |
| 11 Des | QC clean pass → submit-prep selesai → serahkan ke Ivan untuk deploy |
| 12 Des 14:59 WIB (T-72j) | Kemasan selesai (video + README + screenshot) |
| 13 Des | Verifikasi live URL + QC round live → submit (target, ≥24 jam sebelum deadline) |
| 14 Des 14:59 WIB (T-24j) | Semua langkah Ivan selesai |
| 15 Des 14:59 WIB | Deadline. JANGAN deploy baru setelah ini. |

## 13. Batas (tidak dinegosiasikan)

- Tanpa bayar/top-up. Netlify free plan saja. Tanpa akun Ivan (Suneo tidak bikin akun Netlify/GitHub).
- Tanpa wallet/key Ivan. Tanpa data pribadi. Semua teks UI + submission berbahasa Inggris.
- Satu app fokus — bukan dua. Jangan sentuh garapan lain (Cardano, Starlight, Twilio jalan paralel).
- JANGAN SUBMIT — Ivan review dulu sebelum submit (standing rule).

---
*Strategi ditulis 9 Des 2026 ~15:30 WIB, sebelum build. Sumber live: rules Netlify (9 Des 08:00 UTC), showcase 97 apps (9 Des), docs AI Gateway + Database.*
