import Fastify from 'fastify';
import { registerAuthRoutes, requireUser } from './auth.js';
import { migrate, pool } from './db.js';
import { enqueueRegistrationCreated } from './jobs.js';
import { paymentProvider } from './payments.js';
import { getReportingSummary, migrateReporting, recordRegistration } from './reporting-db.js';
import { parseConventionInput, parseRegistrationInput } from './validation.js';

type ResourceConfig = {
  table: string;
  fields: string[];
  required: string[];
  select: string;
};

const resources: Record<string, ResourceConfig> = {
  vendors: {
    table: 'vendors',
    fields: ['convention_id', 'business_name', 'email', 'status'],
    required: ['convention_id', 'business_name', 'email'],
    select: 'id, convention_id, business_name, email, status, created_at',
  },
  volunteers: {
    table: 'volunteers',
    fields: ['convention_id', 'name', 'email', 'shift', 'status'],
    required: ['convention_id', 'name', 'email', 'shift'],
    select: 'id, convention_id, name, email, shift, status, created_at',
  },
  badge_designs: {
    table: 'badge_designs',
    fields: ['convention_id', 'name', 'layout'],
    required: ['convention_id', 'name', 'layout'],
    select: 'id, convention_id, name, layout, created_at',
  },
  check_ins: {
    table: 'check_ins',
    fields: ['registration_id'],
    required: ['registration_id'],
    select: 'id, registration_id, checked_in_at, created_at',
  },
  orders: {
    table: 'orders',
    fields: ['convention_id', 'registration_id', 'amount', 'status'],
    required: ['convention_id', 'registration_id', 'amount'],
    select: 'id, convention_id, registration_id, amount, status, payment_id, created_at',
  },
};

export async function buildApp() {
  const app = Fastify({ logger: true });
  await migrate();
  await migrateReporting();
  registerAuthRoutes(app);

  app.get('/health', async () => ({ status: 'ok' }));

  app.get('/conventions', async () => {
    const result = await pool.query(
      'SELECT id, name, slug, created_at FROM conventions ORDER BY created_at DESC',
    );
    return result.rows;
  });

  app.post('/conventions', async (request, reply) => {
    if (!(await requireUser(request, reply))) {
      return;
    }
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
    if (!(await requireUser(request, reply))) {
      return;
    }
    const input = parseRegistrationInput(request.body);
    if (!input) {
      return reply.code(400).send({ message: 'Valid convention, attendee name, and email are required' });
    }

    try {
      const result = await pool.query(
        'INSERT INTO registrations (convention_id, attendee_name, email) VALUES ($1, $2, $3) RETURNING id, convention_id, attendee_name, email, created_at',
        [input.conventionId, input.attendeeName, input.email],
      );
      try {
        await recordRegistration({
          conventionId: input.conventionId,
          attendeeName: input.attendeeName,
          email: input.email,
        });
      } catch (error) {
        app.log.error(error);
      }
      try {
        await enqueueRegistrationCreated({
          registrationId: result.rows[0].id,
          conventionId: input.conventionId,
        });
      } catch (error) {
        app.log.error(error);
      }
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

  app.get('/reports/summary', async () => getReportingSummary());

  app.get('/audit-logs', async () => {
    const result = await pool.query(
      'SELECT id, action, entity_type, entity_id, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 100',
    );
    return result.rows;
  });

  app.post('/orders/:id/pay', async (request, reply) => {
    if (!(await requireUser(request, reply))) {
      return;
    }

    const { id } = request.params as { id: string };
    const result = await pool.query('SELECT id, amount, status FROM orders WHERE id = $1', [id]);
    const order = result.rows[0];
    if (!order) {
      return reply.code(404).send({ message: 'Order not found' });
    }

    const payment = await paymentProvider.createPayment({
      orderId: id,
      amount: String(order.amount),
      currency: 'USD',
    });
    await pool.query(
      'UPDATE orders SET status = $1, payment_id = $2 WHERE id = $3',
      ['paid', payment.id, id],
    );
    return reply.send({ orderId: id, status: 'paid', payment });
  });

  for (const [resource, config] of Object.entries(resources)) {
    app.get(`/${resource}`, async (request) => {
      const { conventionId } = request.query as { conventionId?: string };
      if (conventionId && config.fields.includes('convention_id')) {
        const result = await pool.query(
          `SELECT ${config.select} FROM ${config.table} WHERE convention_id = $1 ORDER BY created_at DESC`,
          [conventionId],
        );
        return result.rows;
      }

      const result = await pool.query(
        `SELECT ${config.select} FROM ${config.table} ORDER BY created_at DESC`,
      );
      return result.rows;
    });

    app.post(`/${resource}`, async (request, reply) => {
      if (!(await requireUser(request, reply))) {
        return;
      }
      if (typeof request.body !== 'object' || request.body === null) {
        return reply.code(400).send({ message: 'Invalid body' });
      }

      const body = request.body as Record<string, unknown>;
      const columns: string[] = [];
      const values: (string | number)[] = [];

      for (const field of config.fields) {
        const value = body[field];
        if (value === undefined) {
          continue;
        }
        if (typeof value !== 'string' && typeof value !== 'number') {
          return reply.code(400).send({ message: `Invalid ${field}` });
        }
        if (typeof value === 'string' && !value.trim()) {
          if (config.required.includes(field)) {
            return reply.code(400).send({ message: `${field} is required` });
          }
          continue;
        }
        columns.push(field);
        values.push(value);
      }

      for (const field of config.required) {
        if (!columns.includes(field)) {
          return reply.code(400).send({ message: `${field} is required` });
        }
      }

      if (!columns.length) {
        return reply.code(400).send({ message: 'No fields provided' });
      }

      const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');

      try {
        const result = await pool.query(
          `INSERT INTO ${config.table} (${columns.join(', ')}) VALUES (${placeholders}) RETURNING ${config.select}`,
          values,
        );
        try {
          await pool.query(
            'INSERT INTO audit_logs (action, entity_type, entity_id) VALUES ($1, $2, $3)',
            ['create', resource, String(result.rows[0].id)],
          );
        } catch (error) {
          app.log.error(error);
        }
        return reply.code(201).send(result.rows[0]);
      } catch (error) {
        if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23503') {
          return reply.code(404).send({ message: 'Related record not found' });
        }
        throw error;
      }
    });
  }

  return app;
}
