# PACKAGING MANIFEST — ShipWrapped

Satu baris per artefak. Kolom: due | bukti (path/URL) | status.
Update terakhir: 11 Des 2026 ~13:55 WIB.

| Artefak | Due | Bukti | Status |
|---|---|---|---|
| GATE-RECEIPT.md (prebuild gate) | 9 Des 2026 | `GATE-RECEIPT.md` | DONE 9 Des |
| STRATEGY.md | 9 Des 2026 | `STRATEGY.md` | DONE 9 Des |
| App v1 (frontend + Function + stub + dev-server) | 10 Des 2026 | `index.html`, `styles.css`, `app.js`, `stats.js`, `netlify/functions/generate.js`, `netlify.toml` | DONE 9 Des |
| Demo data (real GitHub snapshot) | 9 Des 2026 | `demo-data.json` (torvalds, fetched live 9 Des) | DONE 9 Des |
| QC Round 1 clean pass | 10 Des 2026 | `verify-2026-12-09/verify-result.json` (CLEAN) + 10 screenshots | DONE 9 Des |
| Shadow judge | 10 Des 2026 | `SHADOW-JUDGE.md` (77% SUBMIT) | DONE 9 Des |
| README final | 12 Des 14:59 WIB (T-72j) | `README.md` (live URL diisi 11 Des; diff vs remote = 1 baris) | DONE di workdir — PUSH PENDING (Ivan #1b, due 13 Des) |
| Video demo (<3 mnt, frame 1 = produk jalan) | 12 Des 14:59 WIB (T-72j) | `video-demo/shipwrapped-demo.mp4` (56.8 dtk, 1920x1080, VO Kore, subtitle = VO persis) + `video-demo/notes.md` | DONE 11 Des — REVIEW PENDING (Ivan #3b) |
| Screenshot desktop + 360px (live) | 12 Des 14:59 WIB (T-72j) | `verify-2026-12-11/01`–`08` (live URL) | DONE 11 Des |
| Screenshot pemakaian primitif (Function + meta.primitive) | 12 Des 14:59 WIB (T-72j) | Hasil curl live 11 Des di `verify-2026-12-11/notes.md` (celebrate ai:true gpt-4.1-mini 6 cards, roast ai:true 5 cards, meta live) | DONE 11 Des |
| Repo GitHub publik | 11 Des 2026 (Ivan #1) | https://github.com/Ipan8/shipwrapped (publik, HEAD 8025786, 6 file kunci sha256-identik dengan workdir) | DONE 9 Des |
| Live URL HTTP 200 (Netlify) | 11 Des 2026 (Ivan #2) | https://shipwrapped-4e5d.netlify.app/ (200, main@8025786) | DONE 9 Des |
| AI Gateway aktif di live URL (badge "AI story") | 12 Des 2026 (Ivan #3) | Badge live "AI story · gpt-4.1-mini", diverifikasi ulang QC Round 2 | DONE 11 Des |
| QC Round 2 atas LIVE URL | 13 Des 2026 | `verify-2026-12-11/verify-result.json` (CLEAN 22/22) + `notes.md` | DONE 11 Des (lebih cepat dari rencana) |
| Pre-submit gate (kriteria juri live + pemetaan) | 13 Des 2026 | `SUBMIT-PREP.md` §PRE-SUBMIT GATE (rules dibaca live 11 Des 2026) | DONE 11 Des |
| Submit form | 13 Des 2026 (Ivan #4) | https://www.netlify.com/unwrapped/submit + screenshot konfirmasi | TODO — Ivan (setelah review video) |
| .gitignore (repo bersih) | 10 Des 2026 | `.gitignore` (ada di workdir DAN di repo remote, isi identik) | DONE (TODO lama di manifest ini ternyata sudah selesai) |

## Catatan

- Semua artefak Suneo selesai 11 Des — T-72j terpenuhi 1 hari lebih cepat.
- Yang menahan submit HANYA langkah Ivan (#1b push README, #3b review +
  upload video, #4 submit form + team slug). Semua due 13 Des.
- **Jangan push/deploy apa pun setelah 15 Des 14:59 WIB** (Section 6 rules:
  tidak ada deploy produksi baru sampai pemenang diumumkan 18 Des).
