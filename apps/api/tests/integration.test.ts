import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { buildApp } from '../src/app.js';
import { closeDatabase } from '../src/db.js';
import { closeJobs } from '../src/jobs.js';
import { closeReportingDatabase } from '../src/reporting-db.js';

const integrationEnabled = Boolean(
  process.env.DATABASE_URL && process.env.MYSQL_URL && process.env.REDIS_URL,
);

test('full registration flow', { skip: !integrationEnabled }, async (t) => {
  const app = await buildApp();
  t.after(async () => {
    await app.close();
    await closeJobs();
    await closeReportingDatabase();
    await closeDatabase();
  });

  const suffix = randomUUID();
  const registerResponse = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: {
      name: 'Integration Admin',
      email: `admin-${suffix}@example.com`,
      password: 'integration-password',
    },
  });
  assert.equal(registerResponse.statusCode, 201);
  const { token } = registerResponse.json() as { token: string };
  const headers = { authorization: `Bearer ${token}` };

  const unauthorizedResponse = await app.inject({
    method: 'POST',
    url: '/conventions',
    payload: { name: 'Unauthorized', slug: `unauthorized-${suffix}` },
  });
  assert.equal(unauthorizedResponse.statusCode, 401);

  const conventionResponse = await app.inject({
    method: 'POST',
    url: '/conventions',
    headers,
    payload: { name: 'Integration Convention', slug: `integration-${suffix}` },
  });
  assert.equal(conventionResponse.statusCode, 201);
  const convention = conventionResponse.json() as { id: string };

  const registrationResponse = await app.inject({
    method: 'POST',
    url: '/registrations',
    headers,
    payload: {
      conventionId: convention.id,
      attendeeName: 'Integration Attendee',
      email: `attendee-${suffix}@example.com`,
    },
  });
  assert.equal(registrationResponse.statusCode, 201);
  const registration = registrationResponse.json() as { id: string };

  const vendorResponse = await app.inject({
    method: 'POST',
    url: '/vendors',
    headers,
    payload: {
      convention_id: convention.id,
      business_name: 'Integration Vendor',
      email: `vendor-${suffix}@example.com`,
    },
  });
  assert.equal(vendorResponse.statusCode, 201);

  const orderResponse = await app.inject({
    method: 'POST',
    url: '/orders',
    headers,
    payload: {
      convention_id: convention.id,
      registration_id: registration.id,
      amount: '10.00',
    },
  });
  assert.equal(orderResponse.statusCode, 201);
  const order = orderResponse.json() as { id: string };

  const paymentResponse = await app.inject({
    method: 'POST',
    url: `/orders/${order.id}/pay`,
    headers,
  });
  assert.equal(paymentResponse.statusCode, 200);
  assert.equal((paymentResponse.json() as { status: string }).status, 'paid');

  const reportResponse = await app.inject({ method: 'GET', url: '/reports/summary' });
  assert.equal(reportResponse.statusCode, 200);
  assert.equal((reportResponse.json() as { enabled: boolean }).enabled, true);
});
