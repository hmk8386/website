const DEFAULT_USER = 'hmk8386';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = process.env.GITHUB_USERNAME || DEFAULT_USER;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'hmk8386-website',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const base = `https://api.github.com/users/${encodeURIComponent(user)}`;

  try {
    const [profileResponse, reposResponse] = await Promise.all([
      fetch(base, { headers }),
      fetch(`${base}/repos?per_page=100&sort=updated`, { headers }),
    ]);

    if (!profileResponse.ok) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({
        error: `GitHub user request failed (${profileResponse.status})`,
      });
    }

    if (!reposResponse.ok) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(502).json({
        error: `GitHub repos request failed (${reposResponse.status})`,
      });
    }

    const [profile, repos] = await Promise.all([
      profileResponse.json(),
      reposResponse.json(),
    ]);

    const repoList = Array.isArray(repos) ? repos : [];
    const stars = repoList.reduce(
      (sum, repo) => sum + (Number(repo.stargazers_count) || 0),
      0
    );

    const counts = new Map();
    repoList.forEach(repo => {
      if (repo.fork || !repo.language) return;
      counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    });

    const languages = Array.from(counts, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 6);

    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=300');
    return res.status(200).json({
      tiles: {
        repos: Number(profile.public_repos) || 0,
        stars,
        followers: Number(profile.followers) || 0,
      },
      languages,
    });
  } catch (error) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: 'Failed to fetch GitHub stats' });
  }
}
