// Test script untuk get layout details
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function getLayout() {
  try {
    // Login dulu untuk dapat token
    const loginRes = await fetch(`${API_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@tenant1.com',
        password: 'Admin123!@#',
      }),
    });

    const { accessToken } = await loginRes.json();
    console.log('✅ Login berhasil');

    // Get all layouts
    const layoutsRes = await fetch(`${API_URL}/api/v1/layouts`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const layoutsData = await layoutsRes.json();
    const layouts = Array.isArray(layoutsData) ? layoutsData : layoutsData.data || [];
    console.log('\n📋 Layouts:', JSON.stringify(layouts, null, 2));

    // Get layout detail (cari yang L-Shape)
    const lshapeLayout = layouts.find(l => l.name.includes('L-Shape'));
    if (!lshapeLayout) {
      console.log('❌ Layout L-Shape tidak ditemukan');
      return;
    }

    console.log(`\n🔍 Detail Layout: ${lshapeLayout.name}`);
    console.log(`   ID: ${lshapeLayout.id}`);

    // Get zones
    const zonesRes = await fetch(`${API_URL}/api/v1/layouts/${lshapeLayout.id}/zones`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const zones = await zonesRes.json();
    console.log(`\n📦 Zones (${zones.length}):`);
    zones.forEach(z => {
      console.log(`\n  Zone: ${z.name} (${z.id})`);
      console.log(`    Position: x=${z.x}% y=${z.y}% w=${z.width}% h=${z.height}%`);
      console.log(`    Widget Type: ${z.widgetType || 'null'}`);
      console.log(`    Widget Config: ${JSON.stringify(z.widgetConfig)}`);
      console.log(`    Playlist ID: ${z.playlistId || 'null'}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

getLayout();
