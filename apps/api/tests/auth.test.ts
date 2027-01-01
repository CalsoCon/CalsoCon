import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionToken, hashPassword, verifyPassword } from '../src/password.js';
import { parseLoginInput, parseRegisterInput } from '../src/validation.js';

test('password hash verifies the correct password only', async () => {
  const hash = await hashPassword('correct-password');
  assert.equal(await verifyPassword('correct-password', hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
});

test('session tokens are unique', () => {
  assert.notEqual(createSessionToken(), createSessionToken());
});

test('register input requires a strong password', () => {
  assert.equal(
    parseRegisterInput({ name: 'Admin', email: 'admin@example.com', password: 'short' }),
    null,
  );
  assert.deepEqual(
    parseRegisterInput({ name: ' Admin ', email: ' Admin@Example.com ', password: 'long-password' }),
    { name: 'Admin', email: 'admin@example.com', password: 'long-password' },
  );
});

test('login input normalizes email', () => {
  assert.deepEqual(
    parseLoginInput({ email: ' Admin@Example.com ', password: 'password' }),
    { email: 'admin@example.com', password: 'password' },
  );
});
