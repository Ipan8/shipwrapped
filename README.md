# ShipWrapped — Your 2026 in code, unwrapped

**Netlify Unwrapped, Track 2: Year in Review.** Type any GitHub username and AI turns
a year of public code into a Wrapped-style story — stats, awards, and either a
celebration or a roast. No login, no signup, free.

- **Live site:** https://shipwrapped-4e5d.netlify.app/
- **Primitive used:** Netlify AI Gateway — the story, awards, and roast are written
  by an LLM called through a Netlify Function. Without the gateway, the app is a
  stats table; the narrative is the product.
- **How the primitive is used:** `netlify/functions/generate.js` instantiates the
  OpenAI SDK with no arguments (`new OpenAI()`). On Netlify, the AI Gateway injects
  `OPENAI_API_KEY` + `OPENAI_BASE_URL` at runtime inside the Function. The browser
  never touches the gateway or any key.

## How it works

1. The browser fetches public GitHub data directly (`api.github.com`, CORS-enabled):
   profile + repos (2–3 calls, rate limit is per visitor IP).
2. `stats.js` aggregates it with lifetime and calendar-2026 metrics kept
   strictly separate (lifetime stars/forks/followers/most-starred repo vs
   2026 repos created/pushed, active months, languages of repos active in
   2026). Contributions/commit counts are not in the unauthenticated public
   API, so they are labelled unavailable, never estimated.
3. `POST /api/generate` sends the stats to the Netlify Function, which asks the
   AI Gateway to write narrative text for nine deterministic story slides
   (Year in Numbers → Final Wrapped); the app renders every number itself, so
   cards, recap, and share PNG cannot drift. Tone: Celebrate / Roast.
4. Story cards render vertically with progress segments, keyboard/tap navigation,
   a recap slide (numbers grid, language bars, monthly activity), and a share panel:
   branded PNG download (feed 1080×1350 + story 1080×1920, rendered on canvas
   from the same stats), Share on X / LinkedIn, copy share link (?u=&tone=,
   re-fetched publicly by the recipient), Web Share API + clipboard fallback.
5. **Instant demo:** the demo button uses `demo-data.json`, a snapshot of real
   public GitHub data (Linus Torvalds, fetched 11 Dec 2026) — the app always works,
   even when the GitHub API is rate-limited.

## Run locally

```bash
npm install
# Full local verification (stub stands in for the Netlify AI Gateway):
node stub-server.mjs &            # fake OpenAI endpoint on :8788
OPENAI_API_KEY=dummy OPENAI_BASE_URL=http://127.0.0.1:8788/v1 node dev-server.mjs
# → http://127.0.0.1:8888
```

Without the stub env vars, the Function returns an honest, labelled template
narrative (`ai: false`, "Preview narrative" badge) — the app never blanks and
never pretends to be AI when it isn't.

## Deploy (Netlify — Ivan's step)

The app is deploy-ready: `netlify.toml` + `netlify/functions/` + static files at
the repo root. No build step.

1. Push this folder to a public GitHub repo (e.g. `Ipan8/shipwrapped`).
2. In Netlify: **Add new site → Import an existing project → GitHub → pick the repo**.
   (Or: drag-and-drop the folder onto Netlify Drop — same result.)
3. Deploy. The first production deploy activates the AI Gateway.
4. In the Netlify UI: **AI → enable AI Gateway** if it isn't on already
   (free credit-based plan is enough; no purchase needed).
5. Confirm the live URL returns the story (try the demo, then a real username).
6. **Do not deploy again after the Track 2 deadline** (14 Dec 2026 23:59 PT) until
   winners are announced (18 Dec).

## Submit (Ivan's step)

Submit at https://www.netlify.com/unwrapped/submit with: live site URL, Track 2,
theme "Year in Review", primitive "Netlify AI Gateway", team slug, and one line on
how the app uses the primitive (the Function + gateway, see above). Code repo URL
is optional.

## Honest notes

- Stats cover **public** GitHub activity only. Private work is invisible by design.
- The LLM is instructed to use only the numbers it is given; it must not invent
  figures. If a number is 0 or missing, it is not featured.
- Busiest month counts repos by `pushed_at` month; language ranking counts repos
  by primary language (no extra API calls).
- The AI Gateway activates only after the first production deploy, and gateway
  calls are credit-metered on the free plan ($1 of usage = 180 credits).

## License

MIT.
