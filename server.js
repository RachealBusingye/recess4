const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = process.env.PORT || 3000;
const rootDir = __dirname;
const apartments = require('./data/apartments.json').apartments;
const inquiriesFile = path.join(rootDir, 'data', 'inquiries.json');
const bookingsFile = path.join(rootDir, 'data', 'bookings.json');

function readInquiries() {
  if (!fs.existsSync(inquiriesFile)) {
    return [];
  }

  try {
    return JSON.parse(fs.readFileSync(inquiriesFile, 'utf8'));
  } catch (error) {
    return [];
  }
}

function writeInquiries(data) {
  fs.mkdirSync(path.dirname(inquiriesFile), { recursive: true });
  fs.writeFileSync(inquiriesFile, JSON.stringify(data, null, 2));
}

function readBookings() {
  if (!fs.existsSync(bookingsFile)) {
    return [];
  }

  try {
    return JSON.parse(fs.readFileSync(bookingsFile, 'utf8'));
  } catch (error) {
    return [];
  }
}

function writeBookings(data) {
  fs.mkdirSync(path.dirname(bookingsFile), { recursive: true });
  fs.writeFileSync(bookingsFile, JSON.stringify(data, null, 2));
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml'
  };

  return map[ext] || 'application/octet-stream';
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, { 'Content-Type': getContentType(filePath) });
    res.end(content);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const requestUrl = req.url || '/';
  const parsedUrl = new URL(requestUrl, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  if (req.method === 'GET' && pathname === '/api/apartments') {
    return sendJson(res, 200, apartments);
  }

  if (req.method === 'GET' && pathname.startsWith('/api/apartments/')) {
    const apartmentId = Number(pathname.split('/').pop());
    const apartment = apartments.find((item) => item.id === apartmentId);

    if (!apartment) {
      return sendJson(res, 404, { message: 'Apartment not found' });
    }

    return sendJson(res, 200, apartment);
  }

  if (req.method === 'POST' && pathname === '/api/contact') {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk;
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const { name, email, phone, message } = data;

        if (!name || !email || !phone || !message) {
          return sendJson(res, 400, { message: 'Please fill in all required fields.' });
        }

        const inquiries = readInquiries();
        inquiries.push({
          name,
          email,
          phone,
          message,
          createdAt: new Date().toISOString()
        });
        writeInquiries(inquiries);

        return sendJson(res, 201, { message: 'Thank you for your inquiry. We will contact you shortly.' });
      } catch (error) {
        return sendJson(res, 400, { message: 'Invalid request body.' });
      }
    });

    return;
  }

  if (req.method === 'POST' && pathname === '/api/book') {
    let body = '';

    req.on('data', (chunk) => {
      body += chunk;
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const { apartment, name, email, phone, date } = data;

        if (!apartment || !name || !email || !phone || !date) {
          return sendJson(res, 400, { message: 'Please fill in all booking details.' });
        }

        const bookings = readBookings();
        bookings.push({
          apartment,
          name,
          email,
          phone,
          date,
          createdAt: new Date().toISOString()
        });
        writeBookings(bookings);

        return sendJson(res, 201, { message: 'Your booking request has been received. We will confirm shortly.' });
      } catch (error) {
        return sendJson(res, 400, { message: 'Invalid booking request.' });
      }
    });

    return;
  }

  if (req.method === 'GET') {
    const safePath = pathname === '/' ? '/index.html' : pathname;
    const filePath = path.join(rootDir, safePath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      return sendFile(res, filePath);
    }

    return sendFile(res, path.join(rootDir, 'index.html'));
  }

  res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Method not allowed');
});

server.listen(PORT, () => {
  console.log(`Mara Apartments server running on http://localhost:${PORT}`);
});

module.exports = { server, apartments };
