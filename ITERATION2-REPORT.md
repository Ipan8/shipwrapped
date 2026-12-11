# ShipWrapped Second Iteration — Final Report (11 Dec 2026)

Backup of iteration-1 QC-CLEAN version: `backup-iteration1-20261211/`
(plus older `backup-pre-improvement-20261211/`). QC evidence:
`verify-2026-12-11-iteration2/` (verify-result.json verdict CLEAN, 32/32
browser checks, two consecutive full runs). Nothing pushed/deployed/submitted
by the agent — production still serves the pre-improvement deploy until Ivan
pushes. Deadline 15 Dec 2026 14:59 WIB, submit target 13 Dec.

## Priority 1 — Yearly data accuracy — COMPLETED
Issues found in iteration 1 (real lifetime-as-yearly mislabels):
- Template celebrate card said lifetime total stars were "earned this year".
- shareText implied the lifetime star total was a 2026 result.
- AI prompt mixed lifetime and year facts in one list with "period covered:
  2026", inviting the model to frame lifetime numbers as yearly.
- Recap grid + share PNG showed "total stars/forks/followers/most-starred
  repo" with no period label.
- Demo snapshot (9 Dec) lacked monthly activity / most-active repo /
  original-fork counts (nulls), weakening year cards.

Fixes:
- `stats.js` now documents and separates LIFETIME (total stars/forks,
  followers, public repos, account age/created, most-starred repo of all
  time, lifetime languages) vs CALENDAR-2026 (repos created/pushed, monthly
  activity, active months, busiest month, most recently active repo,
  languages of repos active in 2026, created-repo names). Period is explicit:
  `periodStart` 2026-01-01 → `periodEnd` = fetch date.
- Contributions-2026 and commit counts are `null` by design (GraphQL needs
  auth; public events cover ~90 days, not a year) and labelled unavailable in
  the fineprint and as an "n/a" recap cell — never estimated.
- Every surface labels its category: slide kickers ("4 · Star power —
  lifetime", "1 · Year in numbers — 2026"), recap cells, share PNG rows,
  shareText ("…8 repos updated, 271,512 lifetime stars"), AI prompt (separate
  LIFETIME / 2026 sections + explicit never-label-lifetime-as-yearly rule),
  template narrative.
- Demo snapshot regenerated from live GitHub data 11 Dec 2026 (torvalds:
  271,512 lifetime stars, 8 repos pushed in 2026, 4 created, 7 active
  months, languages-2026 C 86%/C++ 14%); snapshot date + coverage period
  shown in the fineprint. README/DRAFT updated to 11 Dec.

## Priority 2 — Nine-story experience — COMPLETED
Slides are now built deterministically from stats (AI writes text only), so
numbers cannot drift and every card has a distinct purpose:
1 Year in Numbers (2026) · 2 Top Programming Languages (2026, bars) ·
3 Biggest Project (all-time) · 4 Star Power (lifetime) · 5 Coding Activity
(2026 monthly chart) · 6 Achievements · 7 Developer Personality ·
8 AI Year Story · 9 Final Wrapped (labelled recap grid). Kicker eyebrow per
slide; unavailable data is stated on-card instead of forcing a metric.

## Priority 3 — AI Roast mode — COMPLETED
Prompt: roast = punchline-first, built on specific contrasts (created vs
updated, quiet vs busiest months, language dominance, lifetime vs this year),
teasing code/habits never the person; celebrate = achievement-framed, no
shared phrasing. Template fallback rewritten the same way (verified celebrate
vs roast outputs differ in title and every slot; shareText stays factual in
both). Live gateway with the new prompt remains PARTIALLY verified (stub +
template locally; verify after Ivan pushes — same caveat as iteration 1).

## Priority 4 — Real user flow — COMPLETED
Verified end-to-end in Chromium: empty input → inline error; invalid →
inline error; type `torvalds` → validate → Celebrate → real api.github.com
fetch (profile + repos, real loading stages, no fake %) → generate → nine
cards. Unknown user → error view + Retry. Deep link `?u=torvalds&tone=roast`
in a fresh page auto-unwraps with tone preserved. GitHub fetch timeout raised
15s → 40s after slow-egress aborts were observed in QC.

## Priority 5 — Social sharing — COMPLETED (tested, not just present)
- Download PNG: actually downloaded, 1080×1350, 158,817 B.
- Story PNG: actually downloaded, 1080×1920 (9:16), 174,390 B.
- Share X: intent URL captured, text carries "lifetime stars" label.
- Share LinkedIn: share-offsite URL captured.
- Copy share link: clipboard read back; live link carries `?u=torvalds&tone=`.
- More options: Web Share absent → clipboard fallback verified (text + URL).
- Privacy: link contains only username + tone; recipient re-fetches public
  data; note shown in UI. Nothing published by the app.

## Priority 6 — Mobile quality — COMPLETED
Viewports 360×780, 390×844, 412×915, 768×1024: no horizontal overflow
(landing + story), swipe advances, Previous returns, progress indicator
active segment correct, screenshots saved. PNG exports rendered at full
1080-wide resolution regardless of viewport (canvas).

## Priority 7 — QA — COMPLETED
- Unit: aggregateStats synthetic profile (lifetime 151 stars vs year counts
  2/2, languages-year 50/50 vs lifetime 67%, contributions/commits null,
  period fields). Function: celebrate+roast template slot shape, no
  "earned stars this year" string, invalid username → 400.
- Browser E2E: round 1 found 3 issues (count-up animation read mid-flight in
  test, live GitHub egress timeouts aborting at 15s) — fixed test waits +
  timeout, then **32/32 CLEAN, two consecutive full runs**, 0 page errors,
  0 unexpected console/failed requests (intentional unknown-user 404 only).
- Files changed: `stats.js`, `app.js`, `index.html`, `styles.css`,
  `netlify/functions/generate.js`, `demo-data.json`, `stub-server.mjs`,
  `tools/browser-check.mjs`, `README.md`, `DRAFT-SUBMISSION.md`,
  `video-demo/narration.txt`, `video-demo/capture-frames-local.mjs`,
  `video-demo/shipwrapped-demo.mp4` (re-rendered).

## Remaining limitations
- PARTIALLY COMPLETED: live AI gateway with new prompt + CSP headers only
  verifiable after Ivan pushes (stub/template verified locally; new fields
  degrade gracefully — slides are stats-built, AI text optional per slot).
- NOT STARTED (deliberate): server-side rate limiting for /api/generate,
  per-user OG image, commit-level activity (needs auth/quota).
- Repo pagination cap 300: larger accounts get labelled partial lifetime
  totals (unchanged from iteration 1).

## Demo video
Re-rendered from the iteration-2 build: complete journey (landing → typing →
nine cards → star power → roast → mobile → share), VO Gemini TTS Kore
(segments 3–4 re-recorded for the new narration naming the year-vs-lifetime
split), burned-in English subtitles identical to VO. See
`video-demo/notes.md`.

## Langkah Ivan tersisa (persis, due 13 Des; deadline 15 Des 14:59 WIB)
1. Push semua perubahan — `git add -A && git commit && git push`
   (backup/verify/video-demo sudah di-ignore; wajib sebelum deadline,
   Section 6: no deploy after deadline).
2. Kabari Suneo setelah deploy → QC ulang live URL (gateway prompt baru + CSP).
3. Review video baru `video-demo/shipwrapped-demo.mp4` — OK / minta ubah.
4. Upload YouTube unlisted, tempel link ke DRAFT-SUBMISSION.md.
5. Submit form netlify.com/unwrapped/submit + screenshot bukti.
