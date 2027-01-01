import assert from 'node:assert/strict';
import test from 'node:test';
import { parseConventionInput, parseRegistrationInput } from '../src/validation.js';

test('parseConventionInput trims values and normalizes slug', () => {
  assert.deepEqual(
    parseConventionInput({ name: ' CalsoCon ', slug: ' Calso-Con ' }),
    { name: 'CalsoCon', slug: 'calso-con' },
  );
});

test('parseConventionInput rejects invalid slug', () => {
  assert.equal(parseConventionInput({ name: 'CalsoCon', slug: 'Invalid Slug' }), null);
});

test('parseRegistrationInput normalizes email', () => {
  assert.deepEqual(
    parseRegistrationInput({
      conventionId: 'convention-id',
      attendeeName: ' Attendee ',
      email: ' Attendee@Example.com ',
    }),
    {
      conventionId: 'convention-id',
      attendeeName: 'Attendee',
      email: 'attendee@example.com',
    },
  );
});

test('parseRegistrationInput rejects invalid email', () => {
  assert.equal(
    parseRegistrationInput({
      conventionId: 'convention-id',
      attendeeName: 'Attendee',
      email: 'invalid',
    }),
    null,
  );
});
