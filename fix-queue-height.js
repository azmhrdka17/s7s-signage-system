const API_URL = 'https://signage-system-production-7.up.railway.app';

async function fixQueueHeight() {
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

  // Queue Display - FULL HEIGHT 100%!
  const queue = zones.find(z => z.name === 'Queue Display');
  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${queue.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      x: 0,
      y: 0,
      width: 32,
      height: 86, // sama dengan video height
    }),
  });

  console.log('✅ Queue height fixed!');
}

fixQueueHeight();
