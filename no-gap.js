const API_URL = 'https://signage-system-production-7.up.railway.app';

async function noGap() {
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@s7s.local', password: 'ChangeMeNow123!' }),
  });

  const { accessToken } = await loginRes.json();
  const layoutId = '5797ba75-dd92-42ca-aeda-cc1a3e9ed3bf';

  const zonesRes = await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const zones = await zonesRes.json();

  // Queue: 32% kiri
  const queue = zones.find(z => z.name === 'Queue Display');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${queue.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 0, y: 0, width: 32, height: 100 }),
  });

  // Video: mulai dari 32% (NO GAP!)
  const video = zones.find(z => z.name === 'Main Video');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${video.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 32, y: 0, width: 68, height: 86 }),
  });

  // Running Text: mulai dari 32%
  const text = zones.find(z => z.name === 'Running Text');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${text.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 32, y: 86, width: 49, height: 14 }),
  });

  // DateTime: 81%
  const time = zones.find(z => z.name === 'Date Time');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${time.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 81, y: 86, width: 19, height: 14 }),
  });

  console.log('✅ NO GAP!');
}

noGap();
