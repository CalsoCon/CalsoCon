import Fastify from 'fastify';
import { migrate, pool } from './db.js';
import { parseConventionInput, parseRegistrationInput } from './validation.js';

export async function buildApp() {
  const app = Fastify({ logger: true });
  await migrate();

  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/conventions', async () => {
    const result = await pool.query(
      'SELECT id, name, slug, created_at FROM conventions ORDER BY created_at DESC',
    );
    return result.rows;
  });

  app.post('/conventions', async (request, reply) => {
    const input = parseConventionInput(request.body);
    if (!input) {
      return reply.code(400).send({ message: 'Name and a valid slug are required' });
    }

    try {
      const result = await pool.query(
        'INSERT INTO conventions (name, slug) VALUES ($1, $2) RETURNING id, name, slug, created_at',
        [input.name, input.slug],
      );
      return reply.code(201).send(result.rows[0]);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return reply.code(409).send({ message: 'Slug already exists' });
      }
      throw error;
    }
  });

  app.get('/registrations', async (request) => {
    const { conventionId } = request.query as { conventionId?: string };
    if (conventionId) {
      const result = await pool.query(
        'SELECT id, convention_id, attendee_name, email, created_at FROM registrations WHERE convention_id = $1 ORDER BY created_at DESC',
        [conventionId],
      );
      return result.rows;
    }

    const result = await pool.query(
      'SELECT id, convention_id, attendee_name, email, created_at FROM registrations ORDER BY created_at DESC',
    );
    return result.rows;
  });

  app.post('/registrations', async (request, reply) => {
    const input = parseRegistrationInput(request.body);
    if (!input) {
      return reply.code(400).send({ message: 'Valid convention, attendee name, and email are required' });
    }

    try {
      const result = await pool.query(
        'INSERT INTO registrations (convention_id, attendee_name, email) VALUES ($1, $2, $3) RETURNING id, convention_id, attendee_name, email, created_at',
        [input.conventionId, input.attendeeName, input.email],
      );
      return reply.code(201).send(result.rows[0]);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error) {
        if (error.code === '23505') {
          return reply.code(409).send({ message: 'Email already registered for this convention' });
        }
        if (error.code === '23503') {
          return reply.code(404).send({ message: 'Convention not found' });
        }
      }
      throw error;
    }
  });

  return app;
}
