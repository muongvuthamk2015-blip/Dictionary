const fs = require('fs');
const svg = fs.readFileSync('tools/qr_embedded.svg', 'utf8');
let html = fs.readFileSync('open-on-tablet.html', 'utf8');

const target = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=https%3A%2F%2Fmuongvuthamk2015-blip.github.io%2FDictionary%2F" alt="Scan to open on Tablet" />`;

if (html.includes(target)) {
  html = html.replace(target, svg);
  fs.writeFileSync('open-on-tablet.html', html, 'utf8');
  console.log('Successfully embedded offline SVG QR Code into open-on-tablet.html!');
} else {
  console.log('Target string not found');
}
