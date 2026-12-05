export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { action, q, names, gamePassId } = req.query;

  try {
    if (action === 'search' && q) {
      const clean = String(q).trim().replace(/^@/, '');

      const [exactRes, searchRes] = await Promise.all([
        fetch('https://users.roblox.com/v1/usernames/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
        }),
        fetch(
          `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(clean)}&limit=10`
        ),
      ]);

      const exactData = (await exactRes.json())?.data || [];
      const searchData = (await searchRes.json())?.data || [];

      const seen = new Set();
      const users = [];
      for (const u of [...exactData, ...searchData]) {
        if (u?.id && !seen.has(u.id)) {
          seen.add(u.id);
          users.push(u);
        }
      }

      const ids = users.slice(0, 10).map((u) => u.id);
      const thumbMap = {};
      if (ids.length) {
        const tRes = await fetch(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${ids.join(
            ','
          )}&size=150x150&format=Png&isCircular=false`
        );
        const tJson = await tRes.json();
        for (const item of tJson?.data || []) {
          if (item.targetId && item.imageUrl) thumbMap[item.targetId] = item.imageUrl;
        }
      }

      return res.status(200).json({
        users: users.slice(0, 10).map((u) => ({
          id: `rblx_${u.id}`,
          robloxId: u.id,
          username: u.name,
          displayName: u.displayName || u.name,
          hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
          avatarUrl: thumbMap[u.id] || null,
        })),
      });
    }

    if (action === 'users' && names) {
      const list = String(names)
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean);

      const uRes = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: list, excludeBannedUsers: false }),
      });
      const rawUsers = (await uRes.json())?.data || [];

      const ids = rawUsers.map((u) => u.id);
      const thumbMap = {};
      if (ids.length) {
        const tRes = await fetch(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${ids.join(
            ','
          )}&size=150x150&format=Png&isCircular=false`
        );
        const tJson = await tRes.json();
        for (const item of tJson?.data || []) {
          if (item.targetId && item.imageUrl) thumbMap[item.targetId] = item.imageUrl;
        }
      }

      return res.status(200).json({
        users: rawUsers.map((u) => ({
          id: `rblx_${u.id}`,
          robloxId: u.id,
          username: u.name,
          displayName: u.displayName || u.name,
          hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
          avatarUrl: thumbMap[u.id] || null,
        })),
      });
    }

    if (action === 'gamepass' && gamePassId) {
      const gpRes = await fetch(
        `https://thumbnails.roblox.com/v1/game-passes?gamePassIds=${encodeURIComponent(
          gamePassId
        )}&size=150x150&format=Png&isCircular=false`
      );
      const gpJson = await gpRes.json();
      return res.status(200).json({ imageUrl: gpJson?.data?.[0]?.imageUrl || null });
    }

    return res.status(400).json({ error: 'Invalid action' });
  } catch {
    return res.status(500).json({ error: 'Roblox API fetch failed' });
  }
}
