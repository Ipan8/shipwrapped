// Shared GitHub stats aggregation — used by app.js (browser) and tools/make-demo.mjs (node).
// Single source of truth so the demo snapshot and live flow compute identical stats.
// Every number is derived from public GitHub API responses. Nothing is invented:
// - "busiestMonth" counts repos by pushed_at month (label in UI: "most active month, by repos pushed").
// - Language ranking counts repos by their primary `language` field (no extra API calls).
// - "reposUpdated2026" counts repos with pushed_at in 2026 (not commits — commit counts need auth).

export function aggregateStats(profile, repos, year = 2026) {
  const all = Array.isArray(repos) ? repos : [];
  const inYear = (d) => d && new Date(d).getUTCFullYear() === year;

  let totalStars = 0;
  let totalForks = 0;
  const langCounts = {};
  const monthCounts = {};
  let reposUpdatedYear = 0;
  let reposCreatedYear = 0;
  let topRepo = null;
  let newestRepoYear = null;
  let oldestRepo = null;

  for (const r of all) {
    totalStars += r.stargazers_count || 0;
    totalForks += r.forks_count || 0;
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    if (r.pushed_at) {
      const m = r.pushed_at.slice(0, 7);
      monthCounts[m] = (monthCounts[m] || 0) + 1;
      if (inYear(r.pushed_at)) reposUpdatedYear++;
    }
    if (inYear(r.created_at)) {
      reposCreatedYear++;
      if (!newestRepoYear || r.created_at > newestRepoYear.created_at) {
        newestRepoYear = { name: r.name, created_at: r.created_at, language: r.language || null };
      }
    }
    if (!topRepo || (r.stargazers_count || 0) > topRepo.stars) {
      topRepo = {
        name: r.name,
        stars: r.stargazers_count || 0,
        forks: r.forks_count || 0,
        language: r.language || null,
        description: r.description || null,
      };
    }
    if (!oldestRepo || r.created_at < oldestRepo.created_at) {
      oldestRepo = { name: r.name, created_at: r.created_at };
    }
  }

  const topLanguages = Object.entries(langCounts)
    .map(([language, repos]) => ({ language, repos }))
    .sort((a, b) => b.repos - a.repos)
    .slice(0, 5);

  let busiestMonth = null;
  let busiestMonthPushes = 0;
  for (const [m, c] of Object.entries(monthCounts)) {
    if (m.startsWith(String(year)) && c > busiestMonthPushes) {
      busiestMonth = m;
      busiestMonthPushes = c;
    }
  }

  const createdAt = new Date(profile.created_at);
  const accountAgeYears = Math.max(
    0,
    Math.floor((Date.now() - createdAt.getTime()) / (365.25 * 24 * 3600 * 1000)),
  );

  return {
    username: profile.login,
    name: profile.name || profile.login,
    bio: profile.bio || null,
    avatarUrl: profile.avatar_url,
    profileUrl: profile.html_url,
    accountAgeYears,
    followers: profile.followers || 0,
    publicRepos: profile.public_repos || all.length,
    totalStars,
    totalForks,
    topLanguages,
    topRepo,
    newestRepoYear,
    reposCreatedYear,
    reposUpdatedYear,
    busiestMonth,
    busiestMonthPushes,
    oldestRepo,
    year,
  };
}
