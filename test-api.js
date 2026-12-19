const https = require('https');

// Test 1: Login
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
    console.log('✓ Login success');
    console.log('Response structure:', Object.keys(result));
    
    const permissions = result.permissions || result.data?.permissions || [];
    const token = result.accessToken || result.data?.accessToken;
    
    console.log('Token permissions:', permissions.slice(0, 10), '...');
    console.log('Has screen:manage?', permissions.includes('screen:manage'));
    console.log('Has screen:create?', permissions.includes('screen:create'));
    
    // Test 2: Create screen
    console.log('\n--- Testing POST /api/v1/screens ---');
    const screenData = JSON.stringify({
      name: 'Test Player',
      code: 'DEFAULT',
      groupName: 'Lobby',
      location: 'Office'
    });
    
    const createReq = https.request({
      hostname: 'signage-system-production-7.up.railway.app',
      path: '/api/v1/screens',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'Content-Length': screenData.length
      }
    }, (res2) => {
      let data2 = '';
      res2.on('data', chunk => data2 += chunk);
      res2.on('end', () => {
        if (res2.statusCode === 201) {
          console.log('✓ Screen created successfully!');
          console.log(JSON.parse(data2));
        } else {
          console.log('✗ Failed:', res2.statusCode);
          console.log(data2);
        }
      });
    });
    
    createReq.on('error', err => console.error('Request error:', err));
    createReq.write(screenData);
    createReq.end();
  });
});

loginReq.on('error', err => console.error('Login error:', err));
loginReq.write(loginData);
loginReq.end();
