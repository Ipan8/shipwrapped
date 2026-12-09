# PACKAGING MANIFEST — ShipWrapped

Satu baris per artefak. Kolom: due | bukti (path/URL) | status.

| Artefak | Due | Bukti | Status |
|---|---|---|---|
| GATE-RECEIPT.md (prebuild gate) | 9 Des 2026 | `GATE-RECEIPT.md` | DONE 9 Des |
| STRATEGY.md | 9 Des 2026 | `STRATEGY.md` | DONE 9 Des |
| App v1 (frontend + Function + stub + dev-server) | 10 Des 2026 | `index.html`, `styles.css`, `app.js`, `stats.js`, `netlify/functions/generate.js`, `netlify.toml` | DONE 9 Des |
| Demo data (real GitHub snapshot) | 9 Des 2026 | `demo-data.json` (torvalds, fetched live 9 Des) | DONE 9 Des |
| QC Round 1 clean pass | 10 Des 2026 | `verify-2026-12-09/verify-result.json` (CLEAN) + 10 screenshots | DONE 9 Des |
| Shadow judge | 10 Des 2026 | `SHADOW-JUDGE.md` (77% SUBMIT) | DONE 9 Des |
| README final | 12 Des 14:59 WIB (T-72j) | `README.md` (tulis 9 Des; tambah live URL setelah deploy) | DRAFT — update live URL saat deploy |
| Video demo (<3 mnt, frame 1 = produk jalan) | 12 Des 14:59 WIB (T-72j) | `video-demo/shipwrapped-demo.mp4` | TODO — rekam dari build lokal; rekam ulang dari live URL kalau deploy sudah terjadi |
| Screenshot desktop + 360px (live) | 12 Des 14:59 WIB (T-72j) | `verify-2026-12-09/` (lokal, DONE); ulangi dari live URL | TODO (live) |
| Screenshot pemakaian primitif (Function + meta.primitive) | 12 Des 14:59 WIB (T-72j) | `verify-2026-12-09/` (response JSON, DONE lokal); ulangi dari live URL | TODO (live) |
| Repo GitHub publik | 11 Des 2026 (Ivan #1) | https://github.com/Ipan8/shipwrapped (belum dibuat) | TODO — Ivan |
| Live URL HTTP 200 (Netlify) | 11 Des 2026 (Ivan #2) | _(diisi setelah deploy)_ | TODO — Ivan |
| AI Gateway aktif di live URL (badge "AI story") | 12 Des 2026 (Ivan #3) | _(verifikasi setelah deploy)_ | TODO — Ivan |
| QC Round 2 atas LIVE URL | 13 Des 2026 | `verify-2026-12-13/` | TODO — setelah deploy |
| Submit form | 13 Des 2026 (Ivan #4) | https://www.netlify.com/unwrapped/submit + screenshot konfirmasi | TODO — Ivan |
| .gitignore (repo bersih) | 10 Des 2026 | `.gitignore` | TODO — Suneo buat sebelum penyerahan |

## Catatan

- Semua artefak lokal selesai 9 Des — satu hari lebih cepat dari jadwal (target 10 Des).
- Yang menahan submit HANYA deploy + verifikasi live (langkah Ivan). Tidak ada
  artefak Suneo yang tertunda.
