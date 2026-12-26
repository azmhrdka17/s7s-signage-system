// Create layout with better positioning
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function createLayout() {
  try {
    const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@s7s.local',
        password: 'ChangeMeNow123!',
      }),
    });

    const { accessToken } = await loginRes.json();
    console.log('✅ Login berhasil\n');

    // Create layout
    const layoutRes = await fetch(`${API_URL}/api/v1/layouts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        name: 'Layout v2 - Better Positioning',
        description: 'Layout with visible zones',
      }),
    });

    const layout = await layoutRes.json();
    console.log(`✅ Layout: ${layout.name}\n`);

    // Get playlist
    const playlistsRes = await fetch(`${API_URL}/api/v1/playlists`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const playlistsData = await playlistsRes.json();
    const playlists = Array.isArray(playlistsData) ? playlistsData : playlistsData.data || [];
    const playlist = playlists[0];

    console.log(`✅ Playlist: ${playlist?.name}\n`);

    // Create zones - Layout sederhana dulu
    const zones = [
      // Main video - full width top
      {
        name: 'Main Video',
        x: 5,
        y: 5,
        width: 90,
        height: 70,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        playlistId: playlist?.id || null,
      },
      // Running text - bottom
      {
        name: 'Running Text',
        x: 5,
        y: 78,
        width: 70,
        height: 8,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        widgetType: 'running_text',
        widgetConfig: { text: '🎉 Selamat Datang di Sistem Digital Signage S7S 🎉' },
      },
      // DateTime - bottom right
      {
        name: 'DateTime',
        x: 77,
        y: 78,
        width: 18,
        height: 8,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        widgetType: 'datetime',
        widgetConfig: {},
      },
      // Queue 1 - bottom left
      {
        name: 'Queue 1',
        x: 5,
        y: 88,
        width: 22,
        height: 10,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 1 },
      },
      // Queue 2
      {
        name: 'Queue 2',
        x: 28,
        y: 88,
        width: 22,
        height: 10,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 2 },
      },
      // Queue 3
      {
        name: 'Queue 3',
        x: 51,
        y: 88,
        width: 22,
        height: 10,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 3 },
      },
      // Queue 4
      {
        name: 'Queue 4',
        x: 74,
        y: 88,
        width: 21,
        height: 10,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 4 },
      },
    ];

    console.log('📦 Creating zones...\n');
    for (const zone of zones) {
      await fetch(`${API_URL}/api/v1/layouts/${layout.id}/zones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(zone),
      });
      console.log(`  ✅ ${zone.name}`);
    }

    // Publish
    console.log('\n📤 Publishing...');
    await fetch(`${API_URL}/api/v1/layouts/${layout.id}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    console.log('✅ Published\n');

    // Assign to screen
    const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const screensData = await screensRes.json();
    const screens = Array.isArray(screensData) ? screensData : screensData.data || [];
    const screen = screens.find(s => s.code === 'LOBBY01');

    if (screen) {
      await fetch(`${API_URL}/api/v1/screens/${screen.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ activeLayoutId: layout.id }),
      });
      console.log('✅ Assigned to LOBBY01\n');
    }

    console.log('🎉 DONE! Refresh: https://signage-system-player.vercel.app/?code=LOBBY01');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createLayout();
