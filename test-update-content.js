const https = require('https');

const data = JSON.stringify({
  runningText: "SELAMAT DATANG DI SISTEM DIGITAL SIGNAGE S7S - TESTING UPDATE CONTENT",
  videoUrls: [],
  slideUrls: [],
  scheduleTable: []
});

console.log('Updating content for DEFAULT screen...\n');

const req = https.request({
  hostname: 'signage-system-production-7.up.railway.app',
  path: '/api/signage/DEFAULT/content',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
}, (res) => {
  let responseData = '';
  res.on('data', chunk => responseData += chunk);
  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log('✓ Content updated successfully!');
      console.log(JSON.parse(responseData));
      console.log('\n📺 Check player - running text should update!');
    } else {
      console.log('✗ Failed:', res.statusCode);
      console.log(responseData);
    }
  });
});

req.on('error', err => console.error('Error:', err));
req.write(data);
req.end();
