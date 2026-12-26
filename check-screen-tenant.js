const API_URL = 'https://signage-system-production-7.up.railway.app';

async function checkTenant() {
  // Login as admin@s7s.local
  const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@s7s.local',
      password: 'ChangeMeNow123!',
    }),
  });

  const { accessToken, user } = await loginRes.json();
  console.log('User tenant:', user.tenantId);

  // Get screens
  const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const screens = await screensRes.json();

  console.log('\nScreens in this tenant:');
  screens.forEach(s => console.log(`  - ${s.name} (${s.code})`));

  const lobby = screens.find(s => s.code === 'LOBBY01');
  if (lobby) {
    console.log('\n✅ LOBBY01 found in this tenant!');
    console.log('Active layout:', lobby.activeLayout?.name);
  } else {
    console.log('\n❌ LOBBY01 NOT in this tenant!');
  }

  // Get layouts
  const layoutsRes = await fetch(`${API_URL}/api/v1/layouts`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const layouts = await layoutsRes.json();

  console.log('\nLayouts in this tenant:');
  layouts.forEach(l => console.log(`  - ${l.name} (${l.status})`));
}

checkTenant();
