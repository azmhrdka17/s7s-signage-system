const https = require('https');

const data = JSON.stringify({
  pairingCode: 'K277KF',
  name: 'Test Screen Pairing',
  groupName: 'Lobby',
  location: 'Main Hall'
});

const options = {
  hostname: 'signage-system-production-7.up.railway.app',
  path: '/api/v1/screens/pair',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = https.request(options, (res) => {
  let responseData = '';
  
  res.on('data', (chunk) => {
    responseData += chunk;
  });
  
  res.on('end', () => {
    if (res.statusCode === 201) {
      const result = JSON.parse(responseData);
      console.log('✓ Pairing successful!');
      console.log('Screen Code:', result.screen.code);
      console.log('Screen ID:', result.screen.id);
      console.log('Token:', result.token);
      console.log('\nFull response:');
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log('✗ Pairing failed:', res.statusCode);
      console.log(responseData);
    }
  });
});

req.on('error', (error) => {
  console.error('Error:', error);
});

req.write(data);
req.end();
