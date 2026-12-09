// Builds demo-data.json from REAL public GitHub API responses fetched live.
// Run: node tools/make-demo.mjs <username> (profile+repos JSON must exist in /tmp/gh-*.json)
// The snapshot is real public data, labelled with its fetch date — never hand-written numbers.
import { readFileSync, writeFileSync } from "node:fs";
import { aggregateStats } from "../stats.js";

const username = process.argv[2] || "torvalds";
const profile = JSON.parse(readFileSync("/tmp/gh-profile.json", "utf8"));
const repos = JSON.parse(readFileSync("/tmp/gh-repos.json", "utf8"));

if (profile.login.toLowerCase() !== username.toLowerCase()) {
  throw new Error(`profile is for ${profile.login}, not ${username}`);
}

const stats = aggregateStats(profile, repos, 2026);
stats.demo = true;
stats.snapshotDate = new Date().toISOString().slice(0, 10);
stats.snapshotNote =
  "Real public GitHub data snapshot — used for the instant demo so the app always works even when the GitHub API is rate-limited.";

writeFileSync(new URL("../demo-data.json", import.meta.url), JSON.stringify(stats, null, 2) + "\n");
console.log(`demo-data.json written for ${stats.username}:`, JSON.stringify({
  publicRepos: stats.publicRepos,
  totalStars: stats.totalStars,
  totalForks: stats.totalForks,
  topLanguages: stats.topLanguages,
  topRepo: stats.topRepo,
  reposCreatedYear: stats.reposCreatedYear,
  busiestMonth: stats.busiestMonth,
}, null, 2));
