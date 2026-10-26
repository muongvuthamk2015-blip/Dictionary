/**
 * Generates PWA icons:
 * 1. icons/icon.svg
 * 2. icons/icon-192.png
 * 3. icons/icon-512.png
 * 4. icons/apple-touch-icon.png
 * Using pure Node.js (zlib + fs) without external dependencies.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'icons');
fs.mkdirSync(ICONS_DIR, { recursive: true });

// 1. Create clean SVG Icon
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0284c7" />
      <stop offset="100%" stop-color="#0369a1" />
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000" flood-opacity="0.3"/>
    </filter>
  </defs>

  <!-- Rounded Background -->
  <rect width="512" height="512" rx="108" fill="url(#bg)" />

  <!-- Inner Book Container -->
  <g filter="url(#shadow)">
    <!-- Book Back / Cover -->
    <path d="M96 112 C96 98 108 86 122 86 L390 86 C404 86 416 98 416 112 L416 400 C416 414 404 426 390 426 L122 426 C108 426 96 414 96 400 Z" fill="#0f172a" />
    
    <!-- Open Book Pages Left & Right -->
    <path d="M120 120 L248 136 L248 396 L120 380 Z" fill="#f8fafc" />
    <path d="M264 136 L392 120 L392 380 L264 396 Z" fill="#f1f5f9" />
    
    <!-- Book Spine -->
    <rect x="248" y="130" width="16" height="270" fill="#cbd5e1" rx="4" />

    <!-- Ribbon Bookmark -->
    <path d="M250 86 L250 200 L256 186 L262 200 L262 86 Z" fill="url(#gold)" />
  </g>

  <!-- Bilingual Characters -->
  <!-- 'EN' on Left Page -->
  <text x="184" y="270" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="64" fill="#0284c7" text-anchor="middle">EN</text>
  
  <!-- 'ខ្មែរ' on Right Page -->
  <text x="328" y="270" font-family="'Khmer OS Siemreap', 'Kantumruy Pro', 'Khmer OS', sans-serif" font-weight="bold" font-size="52" fill="#0369a1" text-anchor="middle">ខ្មែរ</text>

  <!-- Subtitle Lines / Decorative dots -->
  <circle cx="184" cy="320" r="6" fill="#94a3b8" />
  <circle cx="204" cy="320" r="4" fill="#cbd5e1" />
  <circle cx="164" cy="320" r="4" fill="#cbd5e1" />

  <circle cx="328" cy="320" r="6" fill="#94a3b8" />
  <circle cx="348" cy="320" r="4" fill="#cbd5e1" />
  <circle cx="308" cy="320" r="4" fill="#cbd5e1" />
</svg>`;

fs.writeFileSync(path.join(ICONS_DIR, 'icon.svg'), svg, 'utf8');

// Function to generate pure RGBA PNG binary buffer
function crc32(buf) {
  let table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = ((c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1));
    table[i] = c;
  }
  let crc = 0 ^ (-1);
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ (-1)) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(4 + 4 + len + 4);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const crcBuf = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  buf.writeUInt32BE(crc32(crcBuf), 8 + len);
  return buf;
}

function generatePng(size) {
  // Generate a beautiful solid RGBA image with rounded app theme #0284c7 (2, 132, 199)
  // and gold/white center pattern
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let offset = 0;

  const r0 = 2, g0 = 132, b0 = 199; // #0284c7
  const r1 = 3, g1 = 105, b1 = 161; // #0369a1

  for (let y = 0; y < size; y++) {
    raw[offset++] = 0; // Filter byte 0 (None)
    const factorY = y / size;
    for (let x = 0; x < size; x++) {
      const factorX = x / size;
      // Gradient background
      let r = Math.round(r0 + (r1 - r0) * ((factorX + factorY) / 2));
      let g = Math.round(g0 + (g1 - g0) * ((factorX + factorY) / 2));
      let b = Math.round(b0 + (b1 - b0) * ((factorX + factorY) / 2));
      let a = 255;

      // Draw book cover silhouette in center
      const cx = size / 2;
      const cy = size / 2;
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      const boxW = size * 0.36;
      const boxH = size * 0.38;

      if (dx < boxW && dy < boxH) {
        // Book inner white page
        if (dx > size * 0.02 && dx < boxW - size * 0.03 && dy < boxH - size * 0.03) {
          r = 248; g = 250; b = 252; // White page
        } else if (dx <= size * 0.02) {
          r = 203; g = 213; b = 225; // Spine
        } else {
          r = 15; g = 23; b = 42; // Dark cover border
        }
      }

      // Rounded app icon corners
      const cornerRadius = size * 0.22;
      const qx = x < cornerRadius ? cornerRadius - x : (x > size - cornerRadius ? x - (size - cornerRadius) : 0);
      const qy = y < cornerRadius ? cornerRadius - y : (y > size - cornerRadius ? y - (size - cornerRadius) : 0);
      if (qx * qx + qy * qy > cornerRadius * cornerRadius) {
        a = 0; // Transparent outside corner
      }

      raw[offset++] = r;
      raw[offset++] = g;
      raw[offset++] = b;
      raw[offset++] = a;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // standard filter
  ihdr[12] = 0; // no interlace

  const sig = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  const ihdrChunk = makeChunk('IHDR', ihdr);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

fs.writeFileSync(path.join(ICONS_DIR, 'icon-192.png'), generatePng(192));
fs.writeFileSync(path.join(ICONS_DIR, 'icon-512.png'), generatePng(512));
fs.writeFileSync(path.join(ICONS_DIR, 'apple-touch-icon.png'), generatePng(180));

console.log('Successfully generated icons:');
console.log(' - icons/icon.svg');
console.log(' - icons/icon-192.png');
console.log(' - icons/icon-512.png');
console.log(' - icons/apple-touch-icon.png');
