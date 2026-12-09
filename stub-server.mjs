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
  const rawStars = (prompt.match(/Total stars across public repos: ([\d,]+)/) || [])[1] || "0";
  const stars = Number(rawStars.replace(/,/g, "")).toLocaleString("en-US");
  const repos = (prompt.match(/Public repos: (\d+)/) || [])[1] || "0";
  const topRepo = (prompt.match(/Most-starred repo: ([A-Za-z0-9._-]+)/) || [])[1] || "your work";
  const isRoast = /Tone: ROAST/.test(prompt);

  const story = {
    title: isRoast ? `The year @${user} shipped (mostly) C` : `The year @${user} shipped the world`,
    intro: isRoast
      ? "We read the public record so you don't have to. It's a lot of C."
      : "A year of public code, unwrapped — the numbers, the highlights, and the story behind them.",
    cards: [
      { stat: stars, label: `stars across ${repos} public repos`, text: isRoast ? `Somewhere out there, ${stars} people decided this code was worth a star. Don't let it go to your head.` : `Your public work earned ${stars} stars — that many people found your code worth keeping.` },
      { stat: topRepo, label: "your most-starred repo", text: `${topRepo} is the repo people come back to, year after year.` },
      { stat: "C", label: "your most-used language", text: isRoast ? "C again. At this point the keyboard should just have one key." : "C is your home turf — the language your year was written in." },
      { stat: "November", label: "your busiest month", text: "Your most active month of 2026, measured by repos pushed." },
      { stat: "15 yrs", label: "on GitHub", text: "Fifteen years of shipping, learning, and showing up. That's the real streak." },
    ],
    awards: [
      { name: "The Main Character", reason: `${topRepo} carried the year.` },
      { name: "Fluent in C", reason: "C is the language the year was written in." },
      { name: "Still Shipping", reason: "Repos kept moving all year — the work never stopped." },
    ],
    shareText: `My 2026 in code: ${stars} stars across ${repos} repos. Unwrap yours with ShipWrapped.`,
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
