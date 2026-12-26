const API_URL = 'https://signage-system-production-7.up.railway.app';

async function checkPositions() {
  const res = await fetch(`${API_URL}/api/signage/screens/code/LOBBY01`);
  const data = await res.json();

  const zones = data.activeLayout.zones;

  console.log('Current positions:');
  zones.forEach(z => {
    console.log(`${z.name}: x=${z.x}, y=${z.y}, w=${z.width}, h=${z.height}`);
    if (z.name === 'Queue Display' || z.name === 'Main Video') {
      console.log(`  → End at: ${z.x + z.width}%`);
    }
  });

  const queue = zones.find(z => z.name === 'Queue Display');
  const video = zones.find(z => z.name === 'Main Video');

  console.log(`\nGAP CHECK:`);
  console.log(`Queue ends at: ${queue.x + queue.width}%`);
  console.log(`Video starts at: ${video.x}%`);
  console.log(`GAP = ${video.x - (queue.x + queue.width)}%`);
}

checkPositions();
