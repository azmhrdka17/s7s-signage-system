// Fix Queue Display zone widgetConfig
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function fixQueue() {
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
  const zoneId = '3039cc6c-d9f6-4232-8c92-b15315e58cdf'; // Queue Display zone

  await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${zoneId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      widgetConfig: {
        slots: 5,
        textColor: '#FFFFFF',
        backgroundColor: '#720808',
        highlightColor: '#FFD700',
      },
    }),
  });

  console.log('✅ Queue Display fixed!');
}

fixQueue();
