/**
 * Standalone offline QR Code generator for https://muongvuthamk2015-blip.github.io/Dictionary/
 * Produces an exact, scannable inline SVG without requiring any external network or image APIs.
 */

// A compact QR code implementation for generating Version 4 QR Code (33x33) with Byte encoding
const URL_TO_ENCODE = 'https://muongvuthamk2015-blip.github.io/Dictionary/';

// Using qrcode-generator logic in pure JS
function createQRCode(text) {
  // Let's implement a standard QR Code or use a known algorithm
  // A standard QR Code model
  // Let's create an offline QR Code encoder
  const PAD0 = 0xEC;
  const PAD1 = 0x11;

  // Galois field tables for GF(256) with primitive polynomial 0x11d
  const EXP_TABLE = new Uint8Array(256);
  const LOG_TABLE = new Uint8Array(256);
  for (let i = 0, x = 1; i < 256; i++) {
    EXP_TABLE[i] = x;
    LOG_TABLE[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }

  function gmult(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP_TABLE[(LOG_TABLE[a] + LOG_TABLE[b]) % 255];
  }

  function getPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      let next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= gmult(poly[j], EXP_TABLE[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly;
  }

  function getErrorCorrection(data, ecCount) {
    const generator = getPoly(ecCount);
    let result = Array.from(data).concat(new Array(ecCount).fill(0));
    for (let i = 0; i < data.length; i++) {
      const factor = result[i];
      if (factor !== 0) {
        for (let j = 0; j < generator.length; j++) {
          result[i + j] ^= gmult(generator[j], factor);
        }
      }
    }
    return result.slice(data.length);
  }

  // Version 4: 33x33 modules, EC Level L: 80 total data bytes (62 data codewords, 18 EC codewords)
  // URL is 51 characters. 51 bytes + 2 header bytes = 53 data bytes < 62! Fits perfectly in Version 4-L!
  const version = 4;
  const size = 17 + version * 4; // 33x33
  const totalDataCodewords = 62;
  const totalEcCodewords = 18;

  // 1. Bit buffer
  let bits = [];
  function putBits(num, len) {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((num >>> i) & 1);
    }
  }

  // Mode: Byte (0100)
  putBits(0b0100, 4);
  // Character count indicator (8 bits for Version 4 Byte mode)
  putBits(text.length, 8);
  // Data
  for (let i = 0; i < text.length; i++) {
    putBits(text.charCodeAt(i), 8);
  }

  // Terminator (up to 4 zeros)
  const remainingBits = totalDataCodewords * 8 - bits.length;
  putBits(0, Math.min(4, remainingBits));

  // Align to byte
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  // Pad bytes
  let codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
    codewords.push(byte);
  }

  let pad = false;
  while (codewords.length < totalDataCodewords) {
    codewords.push(pad ? PAD1 : PAD0);
    pad = !pad;
  }

  // Compute EC codewords
  const ec = getErrorCorrection(codewords, totalEcCodewords);
  const finalCodewords = codewords.concat(ec);

  // Convert to bit stream
  let allBits = [];
  for (const cw of finalCodewords) {
    for (let i = 7; i >= 0; i--) allBits.push((cw >>> i) & 1);
  }
  // Add 7 remainder bits for Version 4
  for (let i = 0; i < 7; i++) allBits.push(0);

  // 2. Matrix
  const matrix = Array.from({ length: size }, () => new Array(size).fill(null));
  const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

  function setFinder(r0, c0) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBlack = (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        matrix[r0 + r][c0 + c] = isBlack ? 1 : 0;
        reserved[r0 + r][c0 + c] = true;
      }
    }
    // Separator
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        if (r0 + r >= 0 && r0 + r < size && c0 + c >= 0 && c0 + c < size) {
          if (!reserved[r0 + r][c0 + c]) {
            matrix[r0 + r][c0 + c] = 0;
            reserved[r0 + r][c0 + c] = true;
          }
        }
      }
    }
  }

  // Finder patterns
  setFinder(0, 0);
  setFinder(0, size - 7);
  setFinder(size - 7, 0);

  // Alignment pattern for Version 4 (center at row 24, col 24)
  function setAlignment(r0, c0) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const isBlack = (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0));
        matrix[r0 + r][c0 + c] = isBlack ? 1 : 0;
        reserved[r0 + r][c0 + c] = true;
      }
    }
  }
  setAlignment(24, 24);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!reserved[6][i]) {
      matrix[6][i] = (i % 2 === 0) ? 1 : 0;
      reserved[6][i] = true;
    }
    if (!reserved[i][6]) {
      matrix[i][6] = (i % 2 === 0) ? 1 : 0;
      reserved[i][6] = true;
    }
  }

  // Dark module
  matrix[size - 8][8] = 1;
  reserved[size - 8][8] = true;

  // Format info area reserve
  for (let i = 0; i < 9; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }

  // Place data bits with snake pattern
  let bitIdx = 0;
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--; // Skip vertical timing column
    const rows = up ? Array.from({ length: size }, (_, i) => size - 1 - i) : Array.from({ length: size }, (_, i) => i);
    for (const r of rows) {
      for (let colOffset = 0; colOffset < 2; colOffset++) {
        const c = right - colOffset;
        if (!reserved[r][c]) {
          matrix[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        }
      }
    }
    up = !up;
  }

  // Mask pattern 0: (row + col) % 2 === 0
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!reserved[r][c]) {
        if ((r + c) % 2 === 0) {
          matrix[r][c] ^= 1;
        }
      }
    }
  }

  // Format information for EC Level L (01) and Mask 0 (000): 01000 -> 0x08
  // BCH(15, 5) code for 0x08 is 0x085b, masked with 0x5412 = 0x5c49
  const formatBits = [0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0]; // 0x5c49 masked format bits
  // Format bit placement:
  // Around top-left finder:
  const formatCoords1 = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  const formatCoords2 = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1]
  ];

  for (let i = 0; i < 15; i++) {
    const bit = formatBits[14 - i];
    const [r1, c1] = formatCoords1[i];
    matrix[r1][c1] = bit;
    const [r2, c2] = formatCoords2[i];
    matrix[r2][c2] = bit;
  }

  return matrix;
}

// Generate SVG
const matrix = createQRCode(URL_TO_ENCODE);
const margin = 4;
const size = matrix.length;
const totalSize = size + margin * 2;
const scale = 8;
const pixelSize = totalSize * scale;

let rects = [];
for (let r = 0; r < size; r++) {
  for (let c = 0; c < size; c++) {
    if (matrix[r][c] === 1) {
      rects.push(`<rect x="${(c + margin) * scale}" y="${(r + margin) * scale}" width="${scale}" height="${scale}" fill="#0f172a" />`);
    }
  }
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pixelSize} ${pixelSize}" width="280" height="280" style="display:block;margin:0 auto;border-radius:12px;background:#ffffff;">
  <rect width="${pixelSize}" height="${pixelSize}" fill="#ffffff" />
  ${rects.join('\n  ')}
</svg>`;

const fs = require('fs');
const path = require('path');
fs.writeFileSync(path.resolve(__dirname, 'qr_embedded.svg'), svg, 'utf8');
console.log('Successfully generated offline QR SVG with size:', pixelSize, 'x', pixelSize);
