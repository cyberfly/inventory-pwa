// server.js — Simple development HTTP server
// ============================================================
// Run this to serve the app locally for testing.
// No npm packages needed — uses only Node.js built-in modules.
//
// Usage:
//     node server.js
//
// Then open:  http://localhost:8080
//
// Why do we need a server?
//   Service workers ONLY work when content is served over HTTP(S).
//   Opening index.html directly as a file:// URL will NOT work.
// ============================================================

const http = require('http');
const fs   = require('fs');
const path = require('path');

const PORT = 8080;

// Map file extensions to their HTTP Content-Type header values
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css':  'text/css',
    '.js':   'application/javascript',
    '.json': 'application/json',
    '.png':  'image/png',
    '.jpg':  'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg':  'image/svg+xml',
    '.ico':  'image/x-icon',
    '.webp': 'image/webp',
};

/**
 * Handle every incoming HTTP request.
 *
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse}  res
 */
function handleRequest(req, res) {
    // Convert the URL path to a real file path
    // e.g.  /style.css  →  /Users/…/inventory-pwa/style.css
    let urlPath  = req.url.split('?')[0]; // Strip query strings
    let filePath = path.join(__dirname, urlPath === '/' ? 'index.html' : urlPath);

    const ext         = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, content) => {
        if (err) {
            if (err.code === 'ENOENT') {
                // 404 — file not found
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end(`404 Not Found: ${urlPath}`);
            } else {
                // 500 — server error
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error');
            }
            return;
        }

        // Add the Service-Worker-Allowed header so the SW can control the full scope
        res.writeHead(200, {
            'Content-Type':           contentType,
            'Service-Worker-Allowed': '/',
            'Cache-Control':          'no-cache', // Always serve fresh files during development
        });
        res.end(content);
    });
}

// Create and start the server
const server = http.createServer(handleRequest);

server.listen(PORT, () => {
    console.log('\n✅ Development server running!\n');
    console.log(`   Local:   http://localhost:${PORT}`);
    console.log('\n📱 Tip: On the same Wi-Fi network, phones can access it via your computer\'s IP.');
    console.log('🔄 Press Ctrl+C to stop.\n');
});
