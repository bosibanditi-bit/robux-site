async function fetchHeadshots(ids) {
  if (!ids.length) return {};
  const thumbMap = {};
  const chunks = [];
  for (let i = 0; i < ids.length; i += 50) {
    chunks.push(ids.slice(i, i + 50));
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const res = await fetch(
          `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${chunk.join(
            ','
          )}&size=150x150&format=Png&isCircular=false`
        );
        const json = await res.json();
        for (const item of json?.data || []) {
          if (item.targetId && item.imageUrl) {
            thumbMap[item.targetId] = item.imageUrl;
          }
        }
      } catch {
        // ignore chunk failure
      }
    })
  );

  return thumbMap;
}

// Fetches real, normal, non-famous Roblox players (newer/everyday accounts)
async function fetchRandomNormalPlayers(count = 15) {
  const seeds = ['mateo202', 'noah202', 'luca202', 'leo202', 'kai202', 'omar202'];
  const picked = seeds.sort(() => 0.5 - Math.random()).slice(0, 3);

  const batches = await Promise.all(
    picked.map(async (kw) => {
      try {
        const r = await fetch(
          `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(kw)}&limit=10`
        );
        const j = await r.json();
        return j?.data || [];
      } catch {
        return [];
      }
    })
  );

  const seen = new Set();
  const normalUsers = [];
  for (const u of batches.flat()) {
    if (u?.id && !u.hasVerifiedBadge && !seen.has(u.id)) {
      seen.add(u.id);
      normalUsers.push(u);
    }
  }

  const slice = normalUsers.slice(0, count);
  const thumbs = await fetchHeadshots(slice.map((u) => u.id));

  return slice
    .filter((u) => Boolean(thumbs[u.id]))
    .map((u) => ({
      id: `rblx_${u.id}`,
      robloxId: u.id,
      username: u.name,
      displayName: u.displayName || u.name,
      hasVerifiedBadge: false,
      avatarUrl: thumbs[u.id],
    }));
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const { action, q, names, username, gamePassId } = req.query;

  try {
    // 1. Fetch profile + real friends (falls back to random normal newer players)
    if (action === 'friends' && username) {
      const clean = String(username).trim().replace(/^@/, '');
      const uRes = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      });
      const user = (await uRes.json())?.data?.[0];

      let profile = null;
      let friendsList = [];
      let totalFriends = 41;

      if (user) {
        const fRes = await fetch(`https://friends.roblox.com/v1/users/${user.id}/friends`);
        const fJson = await fRes.json();
        const rawFriends = (fJson?.data || []).filter((f) => !f.isBanned);

        const slice = rawFriends.slice(0, 30);
        const thumbs = await fetchHeadshots([user.id, ...slice.map((f) => f.id)]);

        profile = {
          robloxId: user.id,
          username: user.name,
          displayName: user.displayName || user.name,
          avatarUrl: thumbs[user.id] || null,
        };

        if (slice.length > 0) {
          totalFriends = rawFriends.length;
          friendsList = slice.map((f) => ({
            id: `rblx_${f.id}`,
            robloxId: f.id,
            username: f.name,
            displayName: f.displayName || f.name,
            hasVerifiedBadge: Boolean(f.hasVerifiedBadge),
            avatarUrl: thumbs[f.id] || null,
          }));
        }
      }

      // If no friends returned, load real random normal players instead of famous ones
      if (friendsList.length === 0) {
        friendsList = await fetchRandomNormalPlayers(15);
        totalFriends = Math.max(41, friendsList.length);
      }

      return res.status(200).json({
        profile,
        totalFriends,
        friends: friendsList,
      });
    }

    // 2. Live search any Roblox user + real avatar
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

      const slice = users.slice(0, 10);
      const thumbs = await fetchHeadshots(slice.map((u) => u.id));

      return res.status(200).json({
        users: slice.map((u) => ({
          id: `rblx_${u.id}`,
          robloxId: u.id,
          username: u.name,
          displayName: u.displayName || u.name,
          hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
          avatarUrl: thumbs[u.id] || null,
        })),
      });
    }

    // 3. Batch-resolve exact usernames + real avatars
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
      const thumbs = await fetchHeadshots(rawUsers.map((u) => u.id));

      return res.status(200).json({
        users: rawUsers.map((u) => ({
          id: `rblx_${u.id}`,
          robloxId: u.id,
          username: u.name,
          displayName: u.displayName || u.name,
          hasVerifiedBadge: Boolean(u.hasVerifiedBadge),
          avatarUrl: thumbs[u.id] || null,
        })),
      });
    }

    // 4. Fetch a real Roblox Game Pass icon by ID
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
