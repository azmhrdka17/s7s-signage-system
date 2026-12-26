const API_URL = 'https://signage-system-production-7.up.railway.app';

async function clearPlaylist() {
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@s7s.local',
      password: 'ChangeMeNow123!',
    }),
  });

  const { accessToken } = await loginRes.json();

  // Get playlists
  const playlistsRes = await fetch(`${API_URL}/api/v1/playlists`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const playlists = await playlistsRes.json();
  
  console.log('Playlists:');
  playlists.forEach((p, i) => console.log(`  ${i + 1}. ${p.name} (${p.id})`));

  // Find Lobby playlist
  const lobbyPlaylist = playlists.find(p => p.name.includes('Lobby'));
  
  if (!lobbyPlaylist) {
    console.log('Lobby playlist not found');
    return;
  }

  // Get playlist items
  const playlistRes = await fetch(`${API_URL}/api/v1/playlists/${lobbyPlaylist.id}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const playlist = await playlistRes.json();

  console.log(`\nDeleting items from "${playlist.name}"...`);

  // Delete all items
  for (const item of playlist.items || []) {
    await fetch(`${API_URL}/api/v1/playlists/${lobbyPlaylist.id}/items/${item.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    console.log(`  ✅ Deleted item ${item.id}`);
  }

  console.log('\n✅ Playlist cleared! Now add new media via CMS.');
}

clearPlaylist();
