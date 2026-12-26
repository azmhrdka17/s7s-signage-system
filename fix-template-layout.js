// Fix template layout zones
const API_URL = 'https://signage-system-production-7.up.railway.app';

async function fixLayout() {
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

    const layoutId = '5797ba75-dd92-42ca-aeda-cc1a3e9ed3bf'; // L-Shape template

    // Get zones
    const zonesRes = await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const zones = await zonesRes.json();

    console.log('📦 Current zones:');
    zones.forEach(z => {
      console.log(`  - ${z.name}: ${z.widgetType || 'playlist'}`);
    });

    console.log('\n🔧 Fixing zones...\n');

    // Fix Running Text zone (add text)
    const runningTextZone = zones.find(z => z.name === 'Running Text');
    if (runningTextZone) {
      await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${runningTextZone.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          widgetConfig: {
            text: '🎉 Selamat Datang di Sistem Digital Signage S7S - Terima Kasih Atas Kunjungan Anda 🎉',
          },
        }),
      });
      console.log('  ✅ Running Text: added text');
    }

    // Fix Queue Display zone (change queue_widget to queue)
    const queueZone = zones.find(z => z.name === 'Queue Display');
    if (queueZone) {
      await fetch(`${API_URL}/api/v1/layouts/${layoutId}/zones/${queueZone.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          widgetType: 'queue',
          widgetConfig: {
            slotNumber: 1,
          },
        }),
      });
      console.log('  ✅ Queue Display: changed to queue type with slotNumber=1');
    }

    console.log('\n✅ Zones fixed!\n');
    console.log('🎉 Refresh player: https://signage-system-player.vercel.app/?code=LOBBY01');
    console.log('   (Hard refresh: Ctrl+Shift+R or clear localStorage)');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

fixLayout();
