# ShipWrapped Improvement Pass — Final Report (11 Dec 2026)

Backup of the pre-improvement QC-CLEAN version: `backup-pre-improvement-20261211/`
(includes old video). QC evidence: `verify-2026-12-11-improvement/`
(verify-result.json verdict CLEAN, 29/29 browser checks, two consecutive full
runs, screenshots). Production still serves the pre-improvement deploy until
Ivan pushes — nothing was pushed/deployed/submitted by the agent.

## 1. Audit awal
Static app (index.html + app.js + stats.js + styles.css), one Netlify Function
(`netlify/functions/generate.js`, OpenAI SDK → Netlify AI Gateway, template
fallback labelled `ai:false`), no DB, GitHub public API from the browser,
demo snapshot `demo-data.json` (real torvalds data, 2026-12-09). Identity kept:
dark + amber/orange (roast = warm red), Wrapped storytelling.

## 2. Masalah ditemukan
- Repos capped at first 100 with no label → totals could contradict
  "stars across N public repos" for accounts with >100 repos. **P0**
- Empty/invalid username: silent no-op. Retry button only went home. **P0**
- No fetch timeout; network errors raw; 403/429 conflated, no reset time. **P0**
- Loading steps marked done in bulk (not reflecting real stages). **P0**
- AI failure discarded already-loaded stats. Empty-profile unhandled. **P0**
- Sharing = text only (Web Share/clipboard). No PNG, X/LinkedIn, deep link. **P1**
- No personality/recap cards, no data visualisation. **P1**
- Function trusted client stats payload (prompt-injection surface via strings). **P1**
- No security headers; avatar URL unvalidated; no swipe; weak focus states;
  input row squeezes at ≤420px. **P1/P2**

## 3. File dimodifikasi
`app.js`, `stats.js`, `index.html`, `styles.css`, `netlify/functions/generate.js`,
`netlify.toml` (security headers/CSP), `demo-data.json` (honest new fields only),
`README.md`, `DRAFT-SUBMISSION.md`, `.gitignore` (backup/verify/video excluded
from deploy), `tools/browser-check.mjs` + `stub-server.mjs` (test harness),
`video-demo/capture-frames-local.mjs` (new), `video-demo/shipwrapped-demo.mp4`
(re-rendered).

## 4. Fitur diperbaiki — COMPLETED
- Data accuracy: profile-first fetch, repo pagination to 300, `reposAnalyzed` +
  `dataComplete` + `fetchedAt` period label in fineprint/prompt/template/share
  card; account total vs single-repo stars explicitly distinguished; language
  share %; monthly activity; most-recently-active repo; original/fork counts.
- Journey/loading: 5 real stages (connect → scan page x/y → analyze → AI →
  prepare), no fake percentages.
- Errors: inline validation (empty/invalid), 404, rate-limit with reset time,
  timeout (15s GitHub / 60s generate), network, empty profile, AI failure
  keeps stats; Retry re-runs the actual failed step.
- Security: payload whitelist/type/range sanitisation in the function,
  avatar host allowlist, CSP + nosniff + referrer/permissions headers,
  textContent-only rendering (unchanged), no keys in frontend (unchanged).

## 5. Fitur baru — COMPLETED
- Developer Personality card + Recap slide (numbers grid, language bars,
  monthly-activity chart; snapshot gaps labelled, never invented).
- Share panel: branded PNG download 1080×1350, Story PNG 1080×1920 (canvas,
  same stats object → numbers cannot drift), Share on X, Share on LinkedIn,
  Copy share link (`?u=&tone=` deep link, auto-unwrap on open; privacy note in
  UI), Web Share + clipboard fallback.
- Swipe on card, focus-visible states, ≥44px touch targets, ≤420px layout,
  OG/Twitter meta, aria-live/alert roles.

## 6. Testing
- Unit: aggregateStats on synthetic 250-repo profile (totals exact,
  dataComplete=false at cap, monthly sums correct); function rejects invalid
  username (400), template path returns personality+recap.
- Browser E2E (Playwright, stub gateway + live api.github.com): **29/29** —
  landing, demo 9 slides, real stat 271,587, recap viz, all 6 share buttons,
  PNG download actually downloads, roast regeneration, empty/invalid
  validation, unknown-user error+retry, live torvalds unwrap, 360px no
  overflow (landing+story), 0 page errors, 0 unexpected console/failed
  requests (one intentional GitHub 404 from the unknown-user test, recorded).
- Round 1 found 3 issues (stub regex vs new prompt wording, async
  `e.currentTarget` null, language bars showing counts) — fixed, then two
  consecutive full clean runs. Screenshots in the evidence dir.
- Video: re-rendered 56.8s, same Gemini Kore VO, subtitles word-identical to
  VO, frames from the improved build (share panel visible), spot-checked at
  t=52s. Old video backed up.

## 7. Bug tersisa / keterbatasan jujur
- PARTIALLY COMPLETED: live AI path not re-verified against the real gateway
  with the new prompt (only stub + template locally) — production gateway was
  verified pre-improvement (gpt-4.1-mini); new fields degrade gracefully
  (personality/recap derived client-side if absent). Verify after Ivan pushes.
- PARTIALLY COMPLETED: CSP headers only take effect on Netlify (not tested
  live); policy allows only own assets + api.github.com + GitHub avatars.
- NOT STARTED (deliberate): server-side rate limiting for /api/generate
  (needs Netlify rate-limit config/plan check), commit-level activity
  (needs auth/quota), OG image per user (needs server rendering).
- Repo pagination cap 300: accounts beyond that get labelled partial totals.

## 8. Konfigurasi/API key dibutuhkan
None new. Existing Netlify AI Gateway injection unchanged. No env changes.

## 9. Screenshot/rekaman
`verify-2026-12-11-improvement/*.png` (landing, cards, recap, share, roast,
error, live, mobile) + `video-demo/shipwrapped-demo.mp4`.

## 10. Rekomendasi berikutnya
Push → re-run browser-check against live URL (real gateway + CSP) → Ivan
reviews video → upload unlisted → submit before 15 Dec 14:59 WIB. Post-hackathon:
per-user OG images, commit activity via GraphQL with a token, rate limiting.

## Langkah Ivan tersisa (persis)
1. Push semua file tracked yang berubah (termasuk .gitignore baru; backup/
   verify/video-demo sudah di-ignore) — `git add -A && git commit && git push`.
   Wajib sebelum 15 Des 14:59 WIB (Section 6: no deploy after deadline).
2. Setelah deploy: kabari Suneo untuk QC ulang di live URL (gateway + CSP).
3. Review video baru `video-demo/shipwrapped-demo.mp4` — OK / minta ubah.
4. Upload video ke YouTube unlisted, tempel link ke DRAFT-SUBMISSION.md.
5. Submit form netlify.com/unwrapped/submit (team slug) + screenshot bukti.
