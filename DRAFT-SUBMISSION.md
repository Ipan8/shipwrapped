# DRAFT SUBMISSION — ShipWrapped (English, for netlify.com/unwrapped/submit)

> Draft only — Ivan reviews before submit. Do NOT submit from this file.

## Form fields

- **App name:** ShipWrapped
- **One-line description:** Type any GitHub username and AI turns a year of public code into a Wrapped-style story — stats, awards, and a roast or a celebration.
- **Theme:** Year in Review
- **Netlify primitive used:** Netlify AI Gateway
- **Live site URL:** _(Ivan fills in after deploy)_
- **Netlify team:** _(Ivan fills in — slug from app.netlify.com/teams/<slug>)_
- **Code repo URL (optional):** https://github.com/Ipan8/shipwrapped _(after Ivan pushes)_

## How does your app use the primitive?

ShipWrapped's entire product is the AI Gateway. The browser fetches a user's
public GitHub data and sends the aggregated stats to a Netlify Function
(`netlify/functions/generate.js`), which calls the gateway with the official
OpenAI SDK instantiated bare (`new OpenAI()` — Netlify injects the key and base
URL at runtime). The LLM writes the year-in-review as JSON: a headline, an
intro, 5–6 story cards, 3 awards, and share text — in Celebrate or Roast tone.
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

**Polish.** Mobile-first story cards with progress segments, keyboard/tap
navigation, count-up stats, and a share slide. Zero console errors, zero
failed requests in verification; every number shown is real public GitHub data
(the LLM is instructed to use only the numbers it is given and never invent
figures). Public data only, nothing is stored, free to use.

## What is live vs what is mocked (honesty note for the judges)

- **Live:** public GitHub API fetch (browser), stats aggregation, Netlify
  Function, Netlify AI Gateway narrative (after the first production deploy).
- **Snapshot, labelled in the UI:** the instant demo uses a bundled snapshot of
  real public GitHub data (Linus Torvalds, fetched 9 Dec 2026) so the app works
  even when the GitHub API is rate-limited.
- **Template, labelled in the UI:** if the gateway has not activated yet, the
  Function returns a deterministic template narrative flagged `ai: false` with a
  "Preview narrative" badge. It is never presented as an AI story.
