const API_URL = 'https://signage-system-production-7.up.railway.app';

async function createProperLayout() {
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@s7s.local',
      password: 'ChangeMeNow123!',
    }),
  });

  const { accessToken } = await loginRes.json();

  // Create new layout
  const layoutRes = await fetch(`${API_URL}/api/v1/layouts`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      name: 'L-Shape Queue + Video (Clean)',
      description: 'Proper L-Shape layout',
    }),
  });

  const layout = await layoutRes.json();
  console.log('✅ Layout created:', layout.id);

  // Get playlist
  const playlistsRes = await fetch(`${API_URL}/api/v1/playlists`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const playlists = await playlistsRes.json();
  const playlist = playlists[0];

  // Create zones - L-Shape layout
  const zones = [
    // Queue boxes - LEFT SIDE (vertical)
    { name: 'Queue 1', x: 1, y: 2, width: 15, height: 10, widgetType: 'queue_widget', widgetConfig: { slots: 1 } },
    { name: 'Queue 2', x: 1, y: 13, width: 15, height: 10, widgetType: 'queue_widget', widgetConfig: { slots: 1 } },
    { name: 'Queue 3', x: 1, y: 24, width: 15, height: 10, widgetType: 'queue_widget', widgetConfig: { slots: 1 } },
    { name: 'Queue 4', x: 1, y: 35, width: 15, height: 10, widgetType: 'queue_widget', widgetConfig: { slots: 1 } },
    { name: 'Queue 5', x: 1, y: 46, width: 15, height: 10, widgetType: 'queue_widget', widgetConfig: { slots: 1 } },
    
    // Main Video - CENTER RIGHT
    { name: 'Main Video', x: 17, y: 2, width: 60, height: 54, playlistId: playlist?.id },
    
    // DateTime - TOP RIGHT
    { name: 'DateTime', x: 78, y: 2, width: 21, height: 12, widgetType: 'datetime', widgetConfig: {} },
    
    // Running Text - BOTTOM
    { name: 'Running Text', x: 1, y: 58, width: 98, height: 8, widgetType: 'running_text', widgetConfig: { text: 'Selamat Datang di Sistem Digital Signage S7S' } },
  ];

  for (const zone of zones) {
    await fetch(`${API_URL}/api/v1/layouts/${layout.id}/zones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        ...zone,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        zoneConfig: { backgroundColor: '#000' },
      }),
    });
    console.log('  ✅', zone.name);
  }

  // Publish
  await fetch(`${API_URL}/api/v1/layouts/${layout.id}/publish`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  // Assign to screen
  const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const screens = await screensRes.json();
  const screen = screens.find(s => s.code === 'LOBBY01');

  await fetch(`${API_URL}/api/v1/screens/${screen.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ activeLayoutId: layout.id }),
  });

  console.log('\n🎉 DONE! Refresh player!');
}

createProperLayout();
