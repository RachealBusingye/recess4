const test = require('node:test');
const assert = require('node:assert/strict');
const { app, apartments, inquiries } = require('./server');
const request = require('supertest');

test('GET /api/apartments returns apartment data', async () => {
  const response = await request(app).get('/api/apartments');
  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
  assert.equal(response.body.length, apartments.length);
});

test('POST /api/contact stores an inquiry', async () => {
  const response = await request(app).post('/api/contact').send({
    name: 'Gemma',
    email: 'mara@gmail.com',
    phone: '+256709518860',
    message: 'I would like to schedule a visit.'
  });

  assert.equal(response.status, 201);
  assert.equal(inquiries.length > 0, true);
});
