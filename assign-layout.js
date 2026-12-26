// Assign layout v2 to LOBBY01
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function assignLayout() {
  try {
    const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@s7s.local',
        password: 'ChangeMeNow123!',
      }),
    });

    const { accessToken } = await loginRes.json();
    console.log('✅ Login\n');

    // Get layouts
    const layoutsRes = await fetch(`${API_URL}/api/v1/layouts`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const layoutsData = await layoutsRes.json();
    const layouts = Array.isArray(layoutsData) ? layoutsData : layoutsData.data || [];
    
    console.log('📋 Available layouts:');
    layouts.forEach((l, i) => {
      console.log(`  ${i + 1}. ${l.name} (${l.id}) - ${l.status}`);
    });

    // Find layout v2
    const layout = layouts.find(l => l.name.includes('v2') || l.name.includes('Better'));
    
    if (!layout) {
      console.log('\n❌ Layout v2 not found');
      return;
    }

    console.log(`\n✅ Using: ${layout.name}`);

    // Get screens
    const screensRes = await fetch(`${API_URL}/api/v1/screens`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const screensData = await screensRes.json();
    const screens = Array.isArray(screensData) ? screensData : screensData.data || [];
    const screen = screens.find(s => s.code === 'LOBBY01');

    if (!screen) {
      console.log('❌ Screen LOBBY01 not found');
      return;
    }

    console.log(`✅ Screen: ${screen.name}\n`);

    // Assign layout
    console.log('🔗 Assigning layout to screen...');
    const assignRes = await fetch(`${API_URL}/api/v1/screens/${screen.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        activeLayoutId: layout.id,
      }),
    });

    if (!assignRes.ok) {
      const error = await assignRes.text();
      console.log('❌ Failed:', error);
      return;
    }

    console.log('✅ Layout assigned!\n');
    console.log('🎉 Refresh player: https://signage-system-player.vercel.app/?code=LOBBY01');
    console.log('   (Hard refresh: Ctrl+Shift+R)');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

assignLayout();
