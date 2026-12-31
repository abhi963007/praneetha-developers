import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from './index.js';

const tempFile = path.join(os.tmpdir(), `praneeta-selftest-${process.pid}-${Date.now()}.json`);
const app = createServer({ dataFile: tempFile });

const server = await new Promise((resolve) => {
  const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
});

try {
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');
  assert.equal(health.brand, 'Praneeta Developers');
  assert.equal(health.pages, 7);

  const siteRes = await fetch(`${baseUrl}/api/site-data`);
  assert.equal(siteRes.status, 200);
  const siteData = await siteRes.json();
  assert.equal(siteData.company.name, 'Praneeta Developers');
  assert.equal(siteData.company.email, 'info@praneetadevelopers.in');
  assert.equal(siteData.pages.length, 7);

  const badContactRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firstName: 'A', consent: false }),
  });
  assert.equal(badContactRes.status, 400);

  const goodContactRes = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Arjun',
      lastName: 'Nair',
      email: 'arjun@example.com',
      phone: '+1 415 555 0199',
      interest: 'Buying a Property',
      message: 'Looking for a coastal villa.',
      consent: true,
      check: { seconds: 20 },
      source: { formPage: '/contact-us', sourcePage: '/property/lakshmi-homes-kardanur' },
    }),
  });
  assert.equal(goodContactRes.status, 201);
  const contactJson = await goodContactRes.json();
  assert.equal(contactJson.ok, true);
  assert.ok(contactJson.id);

  const badNewsRes = await fetch(`${baseUrl}/api/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email' }),
  });
  assert.equal(badNewsRes.status, 400);

  const goodNewsRes = await fetch(`${baseUrl}/api/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'reader@example.com', check: { seconds: 20 } }),
  });
  assert.equal(goodNewsRes.status, 201);
  const newsJson = await goodNewsRes.json();
  assert.equal(newsJson.ok, true);
  assert.ok(newsJson.id);

  const badPartnerRes = await fetch(`${baseUrl}/api/channel-partners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName: 'Partner X', consent: false }),
  });
  assert.equal(badPartnerRes.status, 400);

  const goodPartnerRes = await fetch(`${baseUrl}/api/channel-partners`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ramesh Reddy',
      phone: '+91 98490 12345',
      email: 'partner@example.com',
      opportunity: 'Joint Development (Landowner Collaboration)',
      projectDetails: '5-acre clear-title land parcel near Kardanur ready for gated villa development.',
      consent: true,
      check: { seconds: 20 },
    }),
  });
  assert.equal(goodPartnerRes.status, 201);
  const partnerJson = await goodPartnerRes.json();
  assert.equal(partnerJson.ok, true);
  assert.ok(partnerJson.id);

  const popupRes = await fetch(`${baseUrl}/api/popup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Sita Rao',
      phone: '+91 98490 55555',
      email: 'popup@example.com',
      consent: true,
      check: { seconds: 20 },
    }),
  });
  assert.equal(popupRes.status, 201);

  for (const check of [undefined, { seconds: 1 }, { seconds: 20, trap: 'x' }]) {
    const spamRes = await fetch(`${baseUrl}/api/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bot@example.com', check }),
    });
    assert.equal(spamRes.status, 422);
  }

  const leads = JSON.parse(fs.readFileSync(tempFile, 'utf8'));
  assert.equal(leads.length, 4);
  assert.equal(leads.find((l) => l.form === 'popup').name, 'Sita Rao');
  const enquiry = leads.find((l) => l.form === 'enquiry');
  assert.equal(enquiry.name, 'Arjun Nair');
  assert.equal(enquiry.source_page, '/property/lakshmi-homes-kardanur');
  assert.equal(leads.find((l) => l.form === 'partner').email, 'partner@example.com');
  assert.equal(leads.find((l) => l.form === 'newsletter').email, 'reader@example.com');

  const spaRes = await fetch(`${baseUrl}/blogs`);
  assert.equal(spaRes.status, 200);
  const spaHtml = await spaRes.text();
  assert.ok(spaHtml.includes('<div id="root"'), 'SPA fallback should serve root app HTML');

  console.log('All Praneeta Developers API and SPA self-tests passed (13/13 checks).');
} finally {
  await new Promise((resolve) => server.close(resolve));
  if (fs.existsSync(tempFile)) {
    fs.unlinkSync(tempFile);
  }
}
