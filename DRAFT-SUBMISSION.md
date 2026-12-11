# DRAFT SUBMISSION — ShipWrapped (English, for netlify.com/unwrapped/submit)

> Draft only — Ivan reviews before submit. Do NOT submit from this file.

## Form fields

- **App name:** ShipWrapped
- **One-line description:** Type any GitHub username and AI turns a year of public code into a Wrapped-style story — stats, awards, and a roast or a celebration.
- **Theme:** Year in Review
- **Netlify primitive used:** Netlify AI Gateway
- **Live site URL:** https://shipwrapped-4e5d.netlify.app/
- **Netlify team:** _(Ivan fills in — slug from app.netlify.com/teams/<slug>)_
- **Code repo URL (optional):** https://github.com/Ipan8/shipwrapped
- **Demo video link:** _(Ivan fills in — upload `video-demo/shipwrapped-demo.mp4` to YouTube as unlisted, paste link here)_

## How does your app use the primitive?

ShipWrapped's entire product is the AI Gateway. The browser fetches a user's
public GitHub data and sends the aggregated stats to a Netlify Function
(`netlify/functions/generate.js`), which calls the gateway with the official
OpenAI SDK instantiated bare (`new OpenAI()` — Netlify injects the key and base
URL at runtime). The LLM writes the year-in-review as JSON: a headline, an
intro, 5–6 story cards, a developer-personality card, 3 awards, a recap, and share text — in Celebrate or Roast tone.
Without the gateway the app is a stats table; the story is the product. The
Function's response carries `meta: { primitive: "netlify-ai-gateway" }`, and the
UI shows an "AI story · <model>" badge when the live gateway answered. If the
gateway is unavailable, the app falls back to a clearly labelled template
narrative ("Preview narrative") built from the same real stats — it never fakes
an AI answer.

## Description — framed to the judging criteria

**Creativity.** Every December, developers get a "Wrapped" for music — never
for the code they shipped. ShipWrapped is the year in review for builders:
type any public GitHub username, get a Wrapped-style story about that year.
No login, no OAuth, no data export — the two things every other "wrapped"
demands are exactly what this one removes. A Roast/Celebrate toggle rewrites
the whole story in a different voice, and an instant demo (real public data)
means the app always works, even when the GitHub API is rate-limited.

**Use of the Netlify primitive.** The Netlify AI Gateway powers the core
feature: the narrative, the awards, and the roast are all written by an LLM
through a Netlify Function — the gateway is the product, not a badge on it.
The integration follows Netlify's documented pattern (bare SDK, Functions
only, no keys in the browser, no keys stored anywhere).

**Polish.** Mobile-first story cards with progress segments, swipe/keyboard/tap
navigation, count-up stats, a data-viz recap (language bars, monthly activity),
and a share panel with branded PNG cards (feed + 9:16 story), X/LinkedIn
intents, and copyable deep links. Zero console errors, zero
failed requests in verification; every number shown is real public GitHub data
(the LLM is instructed to use only the numbers it is given and never invent
figures). Public data only, nothing is stored, free to use.

## What is live vs what is mocked (honesty note for the judges)

- **Live:** public GitHub API fetch (browser), stats aggregation, Netlify
  Function, Netlify AI Gateway narrative (after the first production deploy).
- **Snapshot, labelled in the UI:** the instant demo uses a bundled snapshot of
  real public GitHub data (Linus Torvalds, fetched 11 Dec 2026) so the app works
  even when the GitHub API is rate-limited.
- **Template, labelled in the UI:** if the gateway has not activated yet, the
  Function returns a deterministic template narrative flagged `ai: false` with a
  "Preview narrative" badge. It is never presented as an AI story.

## Pre-submit gate (11 Dec 2026 — rules read live, mapped in SUBMIT-PREP.md)

- Rules: https://www.netlify.com/unwrapped/rules/ (Section 7, read live
  11 Dec 2026). Three equally weighted criteria: Creativity, Use of the
  Netlify primitive, Polish. This draft frames the description to all three.
- Eligibility: Track 2 (8–14 Dec PT), new app (built 9 Dec), AI Gateway powers
  the core feature, deployed on Netlify, public, free, no login, solo,
  Indonesia eligible (not on the excluded-countries list), English entry.
- Demo video: `video-demo/shipwrapped-demo.mp4` (56.8 s, <3 min) — upload to
  YouTube as unlisted and paste the link in the Video link field above.
- Do NOT publish a new production deploy after the deadline (15 Dec 14:59 WIB)
  until winners are announced (18 Dec).
