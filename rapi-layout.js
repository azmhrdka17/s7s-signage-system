const API_URL = 'https://signage-system-production-7.up.railway.app';

async function rapiLayout() {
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

  const zonesRes = await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const zones = await zonesRes.json();

  // Update Queue Display (kiri, full height)
  const queueZone = zones.find(z => z.name === 'Queue Display');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${queueZone.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      x: 0,
      y: 0,
      width: 32,
      height: 86,
    }),
  });

  // Update Main Video (kanan atas, BESAR)
  const mainVideo = zones.find(z => z.name === 'Main Video');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${mainVideo.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      x: 33,
      y: 0,
      width: 67,
      height: 86,
    }),
  });

  // Update Running Text (bottom left)
  const runningText = zones.find(z => z.name === 'Running Text');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${runningText.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      x: 0,
      y: 87,
      width: 82,
      height: 13,
    }),
  });

  // Update DateTime (bottom right)
  const dateTime = zones.find(z => z.name === 'Date Time');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${dateTime.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      x: 83,
      y: 87,
      width: 17,
      height: 13,
    }),
  });

  console.log('✅ Layout rapi!');
}

rapiLayout();
