// Shared GitHub stats aggregation — used by app.js (browser) and tools/make-demo.mjs (node).
// Single source of truth so the demo snapshot and live flow compute identical stats.
//
// METRIC CATEGORIES (iteration 2 — never mix these up):
// LIFETIME (all-time, as of fetchedAt): totalStars, totalForks, followers,
//   publicRepos, accountAgeYears/accountCreated, topRepo (most-starred ever),
//   topLanguages (share of all analysed repos), original/fork counts.
// CALENDAR-YEAR (Jan 1 of `year` → fetchedAt): reposCreatedYear,
//   reposUpdatedYear, monthlyActivity (repos pushed per month),
//   busiestMonth, mostActiveRepo (most recently pushed in the year),
//   languagesYear (languages of repos pushed/created in the year),
//   activeMonthsYear, newestRepoYear.
// UNAVAILABLE from the unauthenticated public API — always null, always
// labelled in the UI, never invented: contributionsYear (GraphQL needs
// auth), commitsYear (public events only cover ~90 days, not a full year).
// dataComplete=false when pagination was capped: lifetime totals then cover
// only analysed repos and UI/prompt must say so.

export function aggregateStats(profile, repos, year = 2026, meta = {}) {
  const all = Array.isArray(repos) ? repos : [];
  const inYear = (d) => d && new Date(d).getUTCFullYear() === year;
  const fetchedAt = meta.fetchedAt || new Date().toISOString().slice(0, 10);
  let totalStars = 0, totalForks = 0, originalRepos = 0, forkRepos = 0;
  const langCounts = {}, langYearCounts = {}, monthCounts = {};
  const monthlyActivity = Array.from({ length: 12 }, () => 0);
  let reposUpdatedYear = 0, reposCreatedYear = 0;
  let topRepo = null, mostActiveRepo = null, newestRepoYear = null, oldestRepo = null;
  const createdYearNames = [];

  for (const r of all) {
    totalStars += r.stargazers_count || 0;
    totalForks += r.forks_count || 0;
    if (r.fork) forkRepos++; else originalRepos++;
    if (r.language) langCounts[r.language] = (langCounts[r.language] || 0) + 1;
    const activeYear = inYear(r.pushed_at) || inYear(r.created_at);
    if (activeYear && r.language) langYearCounts[r.language] = (langYearCounts[r.language] || 0) + 1;
    if (r.pushed_at) {
      const m = r.pushed_at.slice(0, 7);
      monthCounts[m] = (monthCounts[m] || 0) + 1;
      if (inYear(r.pushed_at)) {
        reposUpdatedYear++;
        monthlyActivity[Number(r.pushed_at.slice(5, 7)) - 1]++;
        if (!mostActiveRepo || r.pushed_at > mostActiveRepo.pushed_at) {
          mostActiveRepo = { name: r.name, pushed_at: r.pushed_at, language: r.language || null, stars: r.stargazers_count || 0 };
        }
      }
    }
    if (inYear(r.created_at)) {
      reposCreatedYear++;
      createdYearNames.push(r.name);
      if (!newestRepoYear || r.created_at > newestRepoYear.created_at) {
        newestRepoYear = { name: r.name, created_at: r.created_at, language: r.language || null };
      }
    }
    if (!topRepo || (r.stargazers_count || 0) > topRepo.stars) {
      topRepo = { name: r.name, stars: r.stargazers_count || 0, forks: r.forks_count || 0, language: r.language || null, description: r.description || null, created_at: r.created_at || null };
    }
    if (!oldestRepo || r.created_at < oldestRepo.created_at) oldestRepo = { name: r.name, created_at: r.created_at };
  }

  const rankLangs = (counts) => {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return Object.entries(counts)
      .map(([language, repos]) => ({ language, repos, share: total ? Math.round((repos / total) * 100) : 0 }))
      .sort((a, b) => b.repos - a.repos).slice(0, 5);
  };

  let busiestMonth = null, busiestMonthPushes = 0;
  for (const [m, c] of Object.entries(monthCounts)) {
    if (m.startsWith(String(year)) && c > busiestMonthPushes) { busiestMonth = m; busiestMonthPushes = c; }
  }
  const accountAgeYears = Math.max(0, Math.floor((new Date(fetchedAt).getTime() - new Date(profile.created_at).getTime()) / (365.25 * 24 * 3600 * 1000)));
  const publicRepos = profile.public_repos ?? all.length;

  return {
    username: profile.login, name: profile.name || profile.login, bio: profile.bio || null,
    avatarUrl: profile.avatar_url, profileUrl: profile.html_url,
    // lifetime
    accountAgeYears, accountCreated: (profile.created_at || "").slice(0, 10) || null,
    followers: profile.followers || 0, following: profile.following ?? null,
    publicRepos, originalRepos, forkRepos, totalStars, totalForks,
    topLanguages: rankLangs(langCounts), topRepo, oldestRepo,
    // calendar-year
    reposCreatedYear, reposUpdatedYear, monthlyActivity,
    activeMonthsYear: monthlyActivity.filter((v) => v > 0).length,
    busiestMonth, busiestMonthPushes, mostActiveRepo, newestRepoYear,
    languagesYear: rankLangs(langYearCounts),
    createdYearNames: createdYearNames.slice(0, 5),
    // unavailable without sign-in — labelled, never invented
    contributionsYear: null, commitsYear: null,
    // coverage
    reposAnalyzed: all.length,
    dataComplete: meta.dataComplete ?? all.length >= publicRepos,
    fetchedAt, year,
    periodStart: `${year}-01-01`, periodEnd: fetchedAt,
  };
}
