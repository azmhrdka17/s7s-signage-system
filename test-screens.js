const https = require('https');

// Login first
const loginData = JSON.stringify({
  email: 'admin@s7s.local',
  password: 'ChangeMeNow123!'
});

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
    
    // Fetch screens
    const screensReq = https.request({
      hostname: 'signage-system-production-7.up.railway.app',
      path: '/api/v1/screens',
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }, (res2) => {
      let data2 = '';
      res2.on('data', chunk => data2 += chunk);
      res2.on('end', () => {
        console.log('\n--- Screens API Response ---');
        console.log('Status:', res2.statusCode);
        console.log('Response:', data2);
        
        if (res2.statusCode === 200) {
          const screens = JSON.parse(data2);
          console.log('\n✓ Total screens:', screens.data?.length || screens.length || 0);
          if (screens.data) {
            screens.data.forEach(s => {
              console.log(`  - ${s.name} (${s.code}) - ${s.status}`);
            });
          }
        }
      });
    });
    
    screensReq.on('error', err => console.error('Screens API error:', err));
    screensReq.end();
  });
});

loginReq.on('error', err => console.error('Login error:', err));
loginReq.write(loginData);
loginReq.end();
