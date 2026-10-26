/**
 * Mobile Sync Local Server
 * Starts an HTTP server on port 8080 and displays all accessible local IPs.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 8080;
const ROOT = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

// Find all local IPv4 network addresses
function getLocalIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push({ name, ip: net.address });
      }
    }
  }
  return ips;
}

const server = http.createServer((req, res) => {
  let reqPath = req.url === '/' ? '/index.html' : req.url.split('?')[0];
  const filePath = path.join(ROOT, decodeURIComponent(reqPath));

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(fs.readFileSync(filePath));
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPs();
  const wifiIP = ips.find(i => /wi-fi|wlan|wireless/i.test(i.name)) || ips[0];

  console.log('================================================================');
  console.log('       KHMER-ENGLISH DICTIONARY - MOBILE SYNC SERVER           ');
  console.log('================================================================');
  console.log('');
  console.log(' [!] ត្រូវប្រាកដថាទូរសព្ទរបស់អ្នកបានភ្ជាប់ Wi-Fi តែមួយជាមួយកុំព្យូទ័រនេះ');
  console.log('');
  console.log(' >>> សូមបើក Browser លើទូរសព្ទ (Chrome ឬ Safari) រួចចូលទៅកាន់ Link នេះ៖');
  console.log('');
  if (wifiIP) {
    console.log(`         http://${wifiIP.ip}:${PORT}`);
  }
  ips.forEach(item => {
    if (!wifiIP || item.ip !== wifiIP.ip) {
      console.log(`     (ឬតាម ${item.name}: http://${item.ip}:${PORT})`);
    }
  });
  console.log('');
  console.log('----------------------------------------------------------------');
  console.log(' ជំហានដំឡើងលើទូរសព្ទ៖');
  console.log('  1. នៅពេលទំព័របើកឡើង សូមចុច "Install App" ឬ "Add to Home Screen"');
  console.log('  2. រង់ចាំ 5 វិនាទី ដើម្បីឱ្យទូរសព្ទទាញយក 10,961 ពាក្យទុកចប់');
  console.log('  3. បន្ទាប់ពីនោះ អ្នកអាចបិទកុំព្យូទ័រ និងបិទ Wi-Fi បាន (Offline 100%)');
  console.log('----------------------------------------------------------------');
  console.log(' ម៉ាស៊ីនបម្រើកំពុងដំណើរការ (ចុច Ctrl + C ដើម្បីបិទ)...');
  console.log('');
});
