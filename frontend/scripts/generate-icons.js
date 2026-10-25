/**
 * Générateur d'icônes PNG pour MediTech PWA
 * Pure Node.js - zéro dépendance externe
 * Usage : node scripts/generate-icons.js
 */

const zlib = require('zlib');
const fs   = require('fs');
const path = require('path');

// ── Table CRC32 ────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[i] = c;
  }
  return t;
})();

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++)
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ -1) >>> 0;
}

// ── Chunk PNG ──────────────────────────────────────────────
function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

// ── Générateur principal ───────────────────────────────────
function generateIcon(size) {
  const cx = size / 2;
  const cy = size / 2;
  const crossHalfLen = size * 0.265;   // longueur bras de croix
  const crossHalfW   = size * 0.055;   // épaisseur bras
  const dotRadius    = size * 0.0625;  // rayon point vert central

  // Données brutes : 1 octet filtre + width*3 octets RGB par ligne
  const rawRows = [];

  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    row[0] = 0; // filtre None
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;

      let r = 0x25, g = 0x63, b = 0xeb; // bleu MediTech

      // Bras vertical de la croix
      if (Math.abs(dx) <= crossHalfW && Math.abs(dy) <= crossHalfLen) {
        r = 255; g = 255; b = 255;
      }
      // Bras horizontal de la croix
      if (Math.abs(dy) <= crossHalfW && Math.abs(dx) <= crossHalfLen) {
        r = 255; g = 255; b = 255;
      }
      // Point vert central (par-dessus la croix)
      if (Math.sqrt(dx * dx + dy * dy) <= dotRadius) {
        r = 0x10; g = 0xb9; b = 0x81;
      }

      const offset = 1 + x * 3;
      row[offset]     = r;
      row[offset + 1] = g;
      row[offset + 2] = b;
    }
    rawRows.push(row);
  }

  const rawData = Buffer.concat(rawRows);
  const compressed = zlib.deflateSync(rawData, { level: 6 });

  // En-tête PNG
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);  // width
  ihdrData.writeUInt32BE(size, 4);  // height
  ihdrData[8]  = 8;  // bit depth
  ihdrData[9]  = 2;  // color type RGB
  ihdrData[10] = 0;  // compression
  ihdrData[11] = 0;  // filter
  ihdrData[12] = 0;  // interlace

  const ihdr = pngChunk('IHDR', ihdrData);
  const idat = pngChunk('IDAT', compressed);
  const iend = pngChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdr, idat, iend]);
}

// ── Main ───────────────────────────────────────────────────
const SIZES  = [72, 96, 128, 144, 152, 192, 384, 512];
const outDir = path.join(__dirname, '..', 'public', 'icons');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
  console.log(`📁 Dossier créé : ${outDir}`);
}

let ok = 0;
for (const size of SIZES) {
  try {
    const png = generateIcon(size);
    const filePath = path.join(outDir, `icon-${size}x${size}.png`);
    fs.writeFileSync(filePath, png);
    console.log(`✅ icon-${size}x${size}.png  (${(png.length / 1024).toFixed(1)} KB)`);
    ok++;
  } catch (e) {
    console.error(`❌ Erreur ${size}x${size}: ${e.message}`);
  }
}

console.log(`\n🎉 ${ok}/${SIZES.length} icônes générées dans public/icons/`);
console.log('👉 Redémarrez npm run dev, puis testez l\'installation PWA sur Android.');
