const API_URL = 'https://signage-system-production-7.up.railway.app';

async function finalRapi() {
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

  // Queue Display - KIRI PENUH
  const queue = zones.find(z => z.name === 'Queue Display');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${queue.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 0, y: 0, width: 31, height: 100 }),
  });

  // Main Video - KANAN PENUH
  const video = zones.find(z => z.name === 'Main Video');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${video.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 31, y: 0, width: 69, height: 86 }),
  });

  // Running Text - BAWAH KIRI
  const text = zones.find(z => z.name === 'Running Text');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${text.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 31, y: 86, width: 50, height: 14 }),
  });

  // DateTime - BAWAH KANAN
  const time = zones.find(z => z.name === 'Date Time');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${time.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ x: 81, y: 86, width: 19, height: 14 }),
  });

  console.log('✅ RAPI!');
}

finalRapi();
