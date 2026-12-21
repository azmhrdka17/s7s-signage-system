const https = require('https');

const loginData = JSON.stringify({
  email: 'admin@s7s.local',
  password: 'ChangeMeNow123!'
});

console.log('Testing screen:read permission...\n');

const loginReq = https.request({
  hostname: 'signage-system-production-7.up.railway.app',
  path: '/api/v1/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': loginData.length
  }
}, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const result = JSON.parse(data);
    const token = result.accessToken;
    
    console.log('✓ Login success');
    console.log('Permissions in token:', result.permissions.filter(p => p.startsWith('screen:')));
    
    // Test GET /api/v1/screens
    const screensReq = https.request({
      hostname: 'signage-system-production-7.up.railway.app',
      path: '/api/v1/screens',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    }, (res2) => {
      let data2 = '';
      res2.on('data', chunk => data2 += chunk);
      res2.on('end', () => {
        console.log('\n--- GET /api/v1/screens ---');
        console.log('Status:', res2.statusCode);
        
        if (res2.statusCode === 200) {
          const result = JSON.parse(data2);
          console.log('✓ SUCCESS! Screens API working');
          console.log('Total screens:', result.data?.length || 0);
          if (result.data && result.data.length > 0) {
            console.log('\nScreens:');
            result.data.forEach(s => {
              console.log(`  - ${s.name} (${s.code})`);
            });
          } else {
            console.log('No screens in database');
          }
        } else if (res2.statusCode === 403) {
          const error = JSON.parse(data2);
          console.log('✗ PERMISSION ERROR:', error.message);
          console.log('Backend still using wrong permission notation!');
        } else {
          console.log('✗ Error:', data2);
        }
      });
    });
    
    screensReq.on('error', err => console.error('Request error:', err));
    screensReq.end();
  });
});

loginReq.on('error', err => console.error('Login error:', err));
loginReq.write(loginData);
loginReq.end();
