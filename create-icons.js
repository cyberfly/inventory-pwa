// create-icons.js
// ============================================================
// Generates the two PNG icon files required by the PWA manifest.
// Run this ONCE before you open the app:
//
//     node create-icons.js
//
// Output:
//     icons/icon-192.png   (used on app launcher, notifications)
//     icons/icon-512.png   (used on splash screen)
//
// No npm packages needed — only Node.js built-in modules.
// ============================================================

const fs   = require('fs');
const zlib = require('zlib');
const path = require('path');

// ── Make sure the icons/ directory exists ──
const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir);

// ============================================================
// PNG FORMAT HELPERS
// A PNG file is a sequence of "chunks".
// Each chunk: [4 bytes length][4 bytes type][data][4 bytes CRC]
// ============================================================

/**
 * Write a 32-bit unsigned integer in Big-Endian byte order.
 * PNG uses big-endian everywhere.
 *
 * @param {number} n
 * @returns {Buffer}
 */
function uint32BE(n) {
    const buf = Buffer.alloc(4);
    buf.writeUInt32BE(n >>> 0, 0);
    return buf;
}

/**
 * Compute a CRC-32 checksum, as required by PNG.
 *
 * @param {Buffer} data
 * @returns {number} unsigned 32-bit CRC
 */
function crc32(data) {
    // Pre-compute the lookup table (256 entries)
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let j = 0; j < 8; j++) {
            c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c;
    }

    // Process each byte
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < data.length; i++) {
        crc = table[(crc ^ data[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
}

/**
 * Build one PNG chunk.
 *
 * @param {string} type - 4-character type code, e.g. 'IHDR'
 * @param {Buffer} data - Chunk payload
 * @returns {Buffer}
 */
function pngChunk(type, data) {
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf  = uint32BE(crc32(Buffer.concat([typeBuf, data])));
    return Buffer.concat([uint32BE(data.length), typeBuf, data, crcBuf]);
}

// ============================================================
// ICON DRAWING
// We draw the icon by setting pixel colours row by row.
// Each pixel is 3 bytes: R, G, B (no alpha channel needed).
// ============================================================

/**
 * Return the RGB colour of one pixel in the icon design.
 * Coordinates are normalised to [0, 1].
 *
 * Design:
 *   • Blue (#2196F3) rounded background
 *   • White box body  (centre)
 *   • White box lid   (top of box)
 *   • Blue divider line in the middle of the box
 *
 * @param {number} nx - normalised x (0 = left, 1 = right)
 * @param {number} ny - normalised y (0 = top,  1 = bottom)
 * @returns {[number, number, number]} [r, g, b]
 */
function pixelColor(nx, ny) {
    // Default: blue background
    let r = 33, g = 150, b = 243;

    // Simple "rounded corner" fade — darken pixels in the very corners
    const cx = Math.abs(nx - 0.5) * 2; // 0 at centre, 1 at edge
    const cy = Math.abs(ny - 0.5) * 2;
    if (cx > 0.88 && cy > 0.88) {
        // Corner — make transparent-ish by using background-colour trick
        return [240, 244, 248]; // light grey (matches app --bg variable)
    }

    // Box body (white rectangle in the lower 55% of the icon)
    if (nx > 0.18 && nx < 0.82 && ny > 0.38 && ny < 0.84) {
        r = 255; g = 255; b = 255;
    }

    // Box lid (white rectangle above the body, slightly narrower)
    if (nx > 0.28 && nx < 0.72 && ny > 0.22 && ny < 0.41) {
        r = 255; g = 255; b = 255;
    }

    // Vertical divider in the middle of the box body (blue line)
    if (r === 255 && Math.abs(nx - 0.50) < 0.025 && ny > 0.38 && ny < 0.84) {
        r = 33; g = 150; b = 243;
    }

    return [r, g, b];
}

/**
 * Build a complete PNG file as a Buffer.
 *
 * @param {number} size - Width and height in pixels (square image)
 * @returns {Buffer} Raw PNG bytes
 */
function buildPNG(size) {
    // PNG magic number — identifies the file format
    const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

    // IHDR chunk: image dimensions and colour mode
    const ihdrData = Buffer.concat([
        uint32BE(size),          // width
        uint32BE(size),          // height
        Buffer.from([
            8,   // bit depth: 8 bits per channel
            2,   // colour type: 2 = RGB (no alpha)
            0,   // compression: 0 (always 0 in PNG)
            0,   // filter method: 0 (always 0 in PNG)
            0,   // interlace: 0 = none
        ]),
    ]);
    const ihdr = pngChunk('IHDR', ihdrData);

    // Build raw pixel data row by row
    // Each row starts with 1 filter byte (we use filter 0 = none)
    // followed by size×3 bytes of RGB pixel data
    const rawRows = [];
    for (let y = 0; y < size; y++) {
        const row = Buffer.alloc(1 + size * 3);
        row[0] = 0; // filter type: none

        for (let x = 0; x < size; x++) {
            const [r, g, b] = pixelColor(x / size, y / size);
            row[1 + x * 3 + 0] = r;
            row[1 + x * 3 + 1] = g;
            row[1 + x * 3 + 2] = b;
        }
        rawRows.push(row);
    }

    // Compress raw pixel data with zlib (required by PNG spec)
    const compressed = zlib.deflateSync(Buffer.concat(rawRows));
    const idat = pngChunk('IDAT', compressed);

    // IEND chunk: marks end of the file (always empty)
    const iend = pngChunk('IEND', Buffer.alloc(0));

    return Buffer.concat([signature, ihdr, idat, iend]);
}

// ── Generate and write both icons ──
console.log('Creating app icons…');

fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), buildPNG(192));
console.log('  ✅ icons/icon-192.png');

fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), buildPNG(512));
console.log('  ✅ icons/icon-512.png');

console.log('\nDone! You can now open the app with:');
console.log('  node server.js');
