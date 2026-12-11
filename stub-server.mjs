// Stub OpenAI-compatible server — stands in for the Netlify AI Gateway locally.
// The Function's OpenAI SDK points here via OPENAI_BASE_URL. Returns a canned,
// valid chat-completions response whose content is a real story JSON for the
// requested username (derived from the prompt stats, not hard-coded numbers).
// Usage: node stub-server.mjs [port]   (default 8788)
import { createServer } from "node:http";

const port = Number(process.argv[2] || 8788);

const server = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  console.log(`[stub] ${req.method} ${req.url}`);
  if (req.url !== "/v1/chat/completions" || req.method !== "POST") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
    return;
  }
  let body = {};
  try { body = JSON.parse(raw); } catch { /* ignore */ }
  const prompt = (body.messages || []).map((m) => m.content || "").join("\n");
  const user = (prompt.match(/@([A-Za-z0-9-]+)/) || [])[1] || "dev";
  const rawStars = (prompt.match(/public repos: ([\d,]+); total forks/) || [])[1] || "0";
  const stars = Number(rawStars.replace(/,/g, "")).toLocaleString("en-US");
  const repos = (prompt.match(/Public repos: (\d+)/) || [])[1] || "0";
  const topRepo = (prompt.match(/Most-starred repo: ([A-Za-z0-9._-]+)/) || [])[1] || "your work";
  const isRoast = /Tone: ROAST/.test(prompt);

  const story = {
    title: isRoast ? `Your 2026, unfortunately documented` : `The year @${user} shipped the world`,
    intro: isRoast
      ? "We read your public GitHub record for 2026 so you don't have to. Brace yourself."
      : "A year of public code, unwrapped — 2026 activity, lifetime highlights, and the story behind them.",
    texts: isRoast ? {
      numbers: "New repos started, repos pushed to — starting projects is clearly your cardio; finishing them is apparently optional.",
      languages: "C again in 2026. At this point the keyboard should just have one key.",
      biggest: `${topRepo} did the heavy lifting while the other repos provided moral support.`,
      stars: `${stars} lifetime stars. Somewhere out there, people trust this code. Bold of them.`,
      activity: "Busiest month on record, and several quiet ones we don't talk about.",
      story: "The 2026 story: new beginnings, active months, and one very patient repo carrying the brand.",
      final: "That was 2026: loud in places, quiet in others, unmistakably yours.",
    } : {
      numbers: "A year of building in public — new repos started and existing ones kept in motion through 2026.",
      languages: "C led the year, powering most of the repos touched. Home turf, defended.",
      biggest: `${topRepo} is the biggest project of all time — lifetime stars and counting.`,
      stars: `${stars} lifetime stars across ${repos} public repos. That's a legacy, not a lucky year.`,
      activity: "A steady rhythm through 2026, peaking in the busiest month. Consistency is the superpower.",
      story: "The 2026 arc: new ideas, repos in motion, written mostly in C. A year worth unwrapping.",
      final: "That was 2026 — a year of public code worth celebrating.",
    },
    awards: [
      { name: "The Main Character", reason: `${topRepo} carried the lifetime numbers.` },
      { name: "Fluent in C", reason: "C is the language the year was written in." },
      { name: "Still Shipping", reason: "Repos kept moving through 2026 — the work never stopped." },
    ],
    personality: { name: "The Main Character", text: isRoast ? "The numbers have spoken, and they have notes." : "Followers along for the ride, all year." },
    shareText: `My 2026 in code: repos updated, ${stars} lifetime stars. Unwrap yours with ShipWrapped.`,
  };

  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({
    id: "chatcmpl-stub",
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model: body.model || "gpt-5-mini",
    choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify(story) }, finish_reason: "stop" }],
    usage: { prompt_tokens: 100, completion_tokens: 200, total_tokens: 300 },
  }));
});

server.listen(port, () => console.log(`[stub] OpenAI-compatible stub: http://127.0.0.1:${port}/v1`));
