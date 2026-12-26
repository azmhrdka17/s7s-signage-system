const API_URL = 'https://signage-system-production-7.up.railway.app';

async function triggerReload() {
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@s7s.local', password: 'ChangeMeNow123!' }),
  });

  const { accessToken } = await loginRes.json();

  // Get screen
  const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const screens = await screensRes.json();
  const screen = screens.find(s => s.code === 'LOBBY01');

  // Re-assign layout (trigger WebSocket)
  await fetch(`${API_URL}/api/v1/screens/${screen.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      activeLayoutId: screen.activeLayoutId, // same layout, just trigger reload
    }),
  });

  console.log('✅ Reload triggered! Refresh player now!');
}

triggerReload();
