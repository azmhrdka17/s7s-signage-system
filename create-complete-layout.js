// Create complete layout with zones and widget configs
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function createCompleteLayout() {
  try {
    // Login - GANTI DENGAN EMAIL/PASSWORD YANG KAMU PAKAI DI CMS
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

    // 1. Create layout
    console.log('📝 Creating layout...');
    const layoutRes = await fetch(`${API_URL}/api/v1/layouts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        name: 'Test Layout - Queue + Video',
        description: 'Layout with queue boxes, video, running text, and datetime',
      }),
    });

    const layout = await layoutRes.json();
    console.log(`✅ Layout created: ${layout.name} (${layout.id})\n`);

    // 2. Get playlists
    const playlistsRes = await fetch(`${API_URL}/api/v1/playlists`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const playlistsData = await playlistsRes.json();
    const playlists = Array.isArray(playlistsData) ? playlistsData : playlistsData.data || [];
    const testPlaylist = playlists.find(p => p.name.includes('Test'));

    if (testPlaylist) {
      console.log(`✅ Found playlist: ${testPlaylist.name} (${testPlaylist.id})\n`);
    }

    // 3. Create zones
    console.log('📦 Creating zones...\n');

    const zones = [
      // Queue boxes (left side)
      {
        name: 'Queue 1',
        x: 1,
        y: 1,
        width: 30,
        height: 18,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 1 },
      },
      {
        name: 'Queue 2',
        x: 1,
        y: 20,
        width: 30,
        height: 18,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 2 },
      },
      {
        name: 'Queue 3',
        x: 1,
        y: 39,
        width: 30,
        height: 18,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 3 },
      },
      {
        name: 'Queue 4',
        x: 1,
        y: 58,
        width: 30,
        height: 18,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        widgetType: 'queue',
        widgetConfig: { slotNumber: 4 },
      },
      // Main video area
      {
        name: 'Main Video',
        x: 33,
        y: 5,
        width: 65,
        height: 60,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        playlistId: testPlaylist?.id || null,
      },
      // Running text (bottom)
      {
        name: 'Running Text',
        x: 1,
        y: 90,
        width: 80,
        height: 8,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        widgetType: 'running_text',
        widgetConfig: { text: 'Selamat Datang di Sistem Antrian Digital S7S' },
      },
      // Date time (bottom right)
      {
        name: 'Date Time',
        x: 82,
        y: 90,
        width: 17,
        height: 8,
        zIndex: 1,
        shape: 'rect',
        borderRadius: 0,
        widgetType: 'datetime',
        widgetConfig: {},
      },
    ];

    for (const zone of zones) {
      const zoneRes = await fetch(`${API_URL}/api/v1/layouts/${layout.id}/zones`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(zone),
      });

      const createdZone = await zoneRes.json();
      console.log(`  ✅ Zone: ${zone.name} (${zone.widgetType || 'playlist'})`);
    }

    // 4. Publish layout
    console.log('\n📤 Publishing layout...');
    const publishRes = await fetch(`${API_URL}/api/v1/layouts/${layout.id}/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    await publishRes.json();
    console.log('✅ Layout published\n');

    // 5. Get screen LOBBY01
    console.log('🖥️  Finding screen LOBBY01...');
    const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const screensData = await screensRes.json();
    const screens = Array.isArray(screensData) ? screensData : screensData.data || [];
    const lobbyScreen = screens.find(s => s.code === 'LOBBY01');

    if (!lobbyScreen) {
      console.log('❌ Screen LOBBY01 not found');
      console.log('Available screens:', screens.map(s => s.code || s.name));
      return;
    }

    console.log(`✅ Found screen: ${lobbyScreen.name} (${lobbyScreen.id})\n`);

    // 6. Assign layout to screen
    console.log('🔗 Assigning layout to screen...');
    const assignRes = await fetch(`${API_URL}/api/v1/screens/${lobbyScreen.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        activeLayoutId: layout.id,
      }),
    });

    await assignRes.json();
    console.log('✅ Layout assigned to screen\n');

    console.log('🎉 DONE! Refresh player: https://signage-system-player.vercel.app/?code=LOBBY01');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createCompleteLayout();
