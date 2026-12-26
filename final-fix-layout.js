const API_URL = 'https://signage-system-production-7.up.railway.app';

async function finalFix() {
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@s7s.local',
      password: 'ChangeMeNow123!',
    }),
  });

  const { accessToken } = await loginRes.json();
  const layoutId = '5797ba75-dd92-42ca-aeda-cc1a3e9ed3bf';

  // Get all zones
  const zonesRes = await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const zones = await zonesRes.json();

  // Delete all queue zones
  for (const zone of zones) {
    if (zone.name.includes('Queue')) {
      await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${zone.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      console.log('Deleted:', zone.name);
    }
  }

  // Create 1 big Queue Display zone (kiri, vertikal 5 boxes)
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      name: 'Queue Display',
      x: 0,
      y: 0,
      width: 31,
      height: 72,
      zIndex: 1,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: { backgroundColor: '#000' },
      widgetType: 'queue_widget',
      widgetConfig: {
        slots: 5,
        textColor: '#FFFFFF',
        backgroundColor: '#720808',
        highlightColor: '#FFD700',
      },
    }),
  });

  // Update Main Video (kanan atas)
  const mainVideo = zones.find(z => z.name === 'Main Video');
  if (mainVideo) {
    await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${mainVideo.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        x: 32,
        y: 0,
        width: 68,
        height: 72,
      }),
    });
  }

  // Update Running Text (bottom)
  const runningText = zones.find(z => z.name === 'Running Text');
  if (runningText) {
    await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${runningText.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        x: 0,
        y: 73,
        width: 81,
        height: 10,
      }),
    });
  }

  // Update DateTime (bottom right)
  const dateTime = zones.find(z => z.name === 'Date Time');
  if (dateTime) {
    await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${dateTime.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        x: 82,
        y: 73,
        width: 18,
        height: 10,
      }),
    });
  }

  console.log('🎉 FINAL FIX DONE!');
}

finalFix();
