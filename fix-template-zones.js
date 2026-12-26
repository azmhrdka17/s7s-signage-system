const API_URL = 'https://signage-system-production-7.up.railway.app';

async function fixTemplate() {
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

  // 1. Delete old Queue Display zone
  const oldQueueZoneId = '3039cc6c-d9f6-4232-8c92-b15315e58cdf';
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${oldQueueZoneId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  console.log('✅ Deleted old Queue Display');

  // 2. Update Main Video position (kanan, lebih besar)
  const mainVideoZoneId = '9fdceffd-9969-4deb-b303-f9305446730b';
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${mainVideoZoneId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      x: 17,
      y: 2,
      width: 60,
      height: 54,
    }),
  });
  console.log('✅ Updated Main Video position');

  // 3. Create 5 Queue boxes (kiri)
  for (let i = 1; i <= 5; i++) {
    await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        name: `Queue ${i}`,
        x: 1,
        y: 2 + ((i - 1) * 11),
        width: 15,
        height: 10,
        zIndex: 1,
        shape: 'rounded',
        borderRadius: 8,
        zoneConfig: { backgroundColor: '#000' },
        widgetType: 'queue_widget',
        widgetConfig: { slots: 1 },
      }),
    });
    console.log(`✅ Created Queue ${i}`);
  }

  console.log('\n🎉 Layout fixed! Refresh player!');
}

fixTemplate();
