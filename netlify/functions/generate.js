// Netlify Function: POST /api/generate
// Core feature — Netlify AI Gateway powers the year-in-review narrative.
// The OpenAI SDK is instantiated with NO arguments: on Netlify, the AI Gateway
// injects OPENAI_API_KEY + OPENAI_BASE_URL at runtime (Functions only, never the browser).
// Locally / before the first production deploy those env vars are absent, so the
// function returns an honest, clearly-labelled template narrative instead of
// pretending to be AI. The UI shows a "Preview narrative" badge in that case.
//
// Model choice: only models from the gateway catalog. gpt-5-mini first (fast, cheap),
// gpt-4.1-mini as fallback. If both fail, template fallback (ai: false).

import OpenAI from "openai";

const MODELS = ["gpt-5-mini", "gpt-4.1-mini"];
const MAX_TOKENS = 900;

export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "POST only" }, { status: 405 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const stats = body?.stats;
  const tone = body?.tone === "roast" ? "roast" : "celebrate";
  if (!stats || typeof stats !== "object" || !stats.username) {
    return Response.json({ error: "Missing stats.username" }, { status: 400 });
  }
  if (JSON.stringify(stats).length > 8192) {
    return Response.json({ error: "Stats payload too large" }, { status: 413 });
  }

  const gatewayReady = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_BASE_URL);
  if (gatewayReady) {
    const ai = await tryGateway(stats, tone);
    if (ai) return Response.json(ai);
    // Gateway present but the call failed: fall through to the labelled template.
  }

  return Response.json({
    ...templateStory(stats, tone),
    ai: false,
    model: null,
    note: gatewayReady
      ? "AI Gateway call failed — showing a preview narrative built from your real stats. Deploy on Netlify to enable the AI story."
      : "Preview narrative — the Netlify AI Gateway activates after the first production deploy. Deploy on Netlify to enable the AI story.",
    meta: { primitive: "netlify-ai-gateway", status: "fallback-template" },
  });
};

async function tryGateway(stats, tone) {
  const client = new OpenAI(); // reads injected OPENAI_API_KEY + OPENAI_BASE_URL
  const prompt = buildPrompt(stats, tone);
  let lastError = null;

  for (const model of MODELS) {
    try {
      const res = await client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You write year-in-review stories for software developers. Return ONLY valid JSON, no markdown, no code fences. Use ONLY the numbers given — never invent numbers, stars, repos, or dates. If a number is 0 or missing, do not feature it. Format numbers of 1,000 or more with thousand separators in every text field (271,587 — never 271587). Write in English.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: MAX_TOKENS,
        temperature: 0.9,
        response_format: { type: "json_object" },
      });
      const text = res.choices?.[0]?.message?.content || "";
      const parsed = JSON.parse(text);
      if (!parsed || !Array.isArray(parsed.cards) || parsed.cards.length < 3) {
        throw new Error("Gateway returned an unexpected shape");
      }
      return {
        title: String(parsed.title || `Your ${stats.year} in code`).slice(0, 120),
        intro: String(parsed.intro || "").slice(0, 300),
        cards: parsed.cards.slice(0, 6).map((c) => ({
          stat: String(c.stat ?? "").slice(0, 40),
          label: String(c.label ?? "").slice(0, 80),
          text: String(c.text ?? "").slice(0, 280),
        })),
        awards: (Array.isArray(parsed.awards) ? parsed.awards : []).slice(0, 3).map((a) => ({
          name: String(a.name ?? "").slice(0, 60),
          reason: String(a.reason ?? "").slice(0, 200),
        })),
        shareText: String(parsed.shareText || "").slice(0, 200),
        ai: true,
        model,
        tone,
        meta: { primitive: "netlify-ai-gateway", status: "live" },
      };
    } catch (err) {
      lastError = err;
      console.error(`[generate] model ${model} failed:`, err?.message || err);
    }
  }
  console.error("[generate] all gateway models failed:", lastError?.message || lastError);
  return null;
}

function buildPrompt(stats, tone) {
  const toneLine =
    tone === "roast"
      ? "Tone: ROAST — playful, teasing, affectionate. Poke fun at the numbers (too much C, too few new repos, a suspiciously quiet year) but never mean, never personal, never about the person, only about the code stats."
      : "Tone: CELEBRATE — warm, proud, a little awe-struck. Make the year feel like an achievement worth unwrapping.";
  return [
    `${toneLine}`,
    "",
    `Write a year-in-review story for GitHub user @${stats.username} (${stats.name || stats.username}), year ${stats.year}.`,
    "Facts (public GitHub data only — use ONLY these numbers):",
    `- Public repos: ${stats.publicRepos}; account age: ${stats.accountAgeYears} years; followers: ${stats.followers}`,
    `- Total stars across public repos: ${stats.totalStars}; total forks: ${stats.totalForks}`,
    `- Top languages (by repo count): ${stats.topLanguages.map((l) => `${l.language} (${l.repos})`).join(", ") || "none"}`,
    `- Most-starred repo: ${stats.topRepo ? `${stats.topRepo.name} — ${stats.topRepo.stars} stars, ${stats.topRepo.language || "unknown language"}` : "none"}`,
    `- Repos created in ${stats.year}: ${stats.reposCreatedYear}; repos updated in ${stats.year}: ${stats.reposUpdatedYear}`,
    `- Busiest month (by repos pushed): ${stats.busiestMonth || "n/a"} (${stats.busiestMonthPushes} repos pushed)`,
    `- Oldest repo: ${stats.oldestRepo ? `${stats.oldestRepo.name} (${stats.oldestRepo.created_at.slice(0, 10)})` : "n/a"}`,
    "",
    "Return JSON with exactly these keys:",
    '- "title": a short punchy headline for the whole year (max 10 words).',
    '- "intro": one sentence that sets up the story.',
    '- "cards": 5 or 6 items, each {"stat": "big display number or word, e.g. \\"257,829\\"", "label": "short label, e.g. \\"stars on linux\\"", "text": "1-2 sentences tying the number to the year"}. Order them like a story: open big, then languages, then the top repo, then momentum, then a closer.',
    '- "awards": exactly 3 items, each {"name": "a fun award title, e.g. \\"The Night Owl\\"", "reason": "one sentence, grounded in the facts above"}.',
    '- "shareText": one post-ready line under 200 characters, e.g. "My 2026 in code: 271,587 stars across 13 repos. Unwrap yours."',
  ].join("\n");
}

// Deterministic template narrative — used ONLY when the gateway is unavailable.
// Every line is built from the real stats; nothing is invented. Labelled ai: false.
function templateStory(stats, tone) {
  const year = stats.year || 2026;
  const topLang = stats.topLanguages?.[0]?.language || "code";
  const roast = tone === "roast";
  const cards = [
    {
      stat: fmt(stats.totalStars),
      label: `stars across ${stats.publicRepos} public repos`,
      text: roast
        ? `Somewhere out there, ${fmt(stats.totalStars)} people decided your code was worth a star. Don't let it go to your head.`
        : `Your public work earned ${fmt(stats.totalStars)} stars this year — that's ${fmt(stats.totalStars)} people who found your code worth keeping.`,
    },
    {
      stat: stats.topRepo ? stats.topRepo.name : "—",
      label: stats.topRepo ? `your most-starred repo · ${fmt(stats.topRepo.stars)} stars` : "most-starred repo",
      text: stats.topRepo
        ? roast
          ? `${stats.topRepo.name} did all the heavy lifting while your other ${stats.publicRepos - 1} repos watched. Classic.`
          : `${stats.topRepo.name} is the repo people come back to — ${fmt(stats.topRepo.stars)} stars and counting.`
        : "No starred repos yet — every big year starts with a first star.",
    },
    {
      stat: topLang,
      label: "your most-used language",
      text: roast
        ? `${topLang} again. At this point your keyboard should just have one key.`
        : `${topLang} is your home turf — the language your year was written in.`,
    },
    {
      stat: String(stats.reposCreatedYear),
      label: `new repos started in ${year}`,
      text:
        stats.reposCreatedYear > 0
          ? roast
            ? `${stats.reposCreatedYear} new repos. How many of them have a README? Be honest.`
            : `${stats.reposCreatedYear} new repos started — new ideas, new beginnings.`
          : `No new repos in ${year} — sometimes the bravest move is finishing what you started.`,
    },
    {
      stat: stats.busiestMonth ? monthName(stats.busiestMonth) : "—",
      label: "your busiest month",
      text: stats.busiestMonth
        ? `In ${monthName(stats.busiestMonth)} you pushed ${stats.busiestMonthPushes} repos — your most active month of ${year}.`
        : "A quiet year on the surface — the commits will tell the real story.",
    },
    {
      stat: `${stats.accountAgeYears} yrs`,
      label: "on GitHub",
      text: roast
        ? `${stats.accountAgeYears} years on GitHub and you still haven't run out of ideas. Suspicious. Impressive, but suspicious.`
        : `${stats.accountAgeYears} years of shipping, learning, and showing up. That's the real streak.`,
    },
  ];
  return {
    title: `Your ${year} in code`,
    intro: roast
      ? `We read your public GitHub year so you don't have to. Brace yourself.`
      : `A year of public code, unwrapped — the numbers, the highlights, and the story behind them.`,
    cards,
    awards: [
      { name: "The Main Character", reason: `Your most-starred repo, ${stats.topRepo?.name || "your work"}, carried the year.` },
      { name: `Fluent in ${topLang}`, reason: `${topLang} is the language your year was written in.` },
      { name: "Still Shipping", reason: `${stats.reposUpdatedYear} repos updated in ${year} — the work never stopped.` },
    ],
    shareText: `My ${year} in code: ${fmt(stats.totalStars)} stars across ${stats.publicRepos} repos. Unwrap yours with ShipWrapped.`,
    tone,
  };
}

function fmt(n) {
  return Number(n || 0).toLocaleString("en-US");
}

function monthName(ym) {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const m = parseInt((ym || "").slice(5, 7), 10);
  return months[m - 1] || ym;
}

export const config = { path: "/api/generate" };
