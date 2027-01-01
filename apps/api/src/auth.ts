import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { pool } from './db.js';
import { createSessionToken, hashPassword, verifyPassword } from './password.js';
import { parseLoginInput, parseRegisterInput } from './validation.js';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
};

export function getBearerToken(request: FastifyRequest) {
  const authorization = request.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    return null;
  }
  return authorization.slice(7).trim() || null;
}

export async function getSessionUser(token: string): Promise<SessionUser | null> {
  const result = await pool.query(
    `SELECT u.id, u.name, u.email
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = $1 AND s.expires_at > now()`,
    [token],
  );
  return (result.rows[0] as SessionUser | undefined) ?? null;
}

export async function requireUser(request: FastifyRequest, reply: FastifyReply) {
  const token = getBearerToken(request);
  const user = token ? await getSessionUser(token) : null;
  if (!user) {
    await reply.code(401).send({ message: 'Authentication required' });
    return null;
  }
  return user;
}

async function createSession(userId: string) {
  const token = createSessionToken();
  await pool.query(
    `INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, now() + interval '7 days')`,
    [token, userId],
  );
  return token;
}

export function registerAuthRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (request, reply) => {
    const input = parseRegisterInput(request.body);
    if (!input) {
      return reply.code(400).send({ message: 'Valid name, email, and password are required' });
    }

    const passwordHash = await hashPassword(input.password);
    try {
      const result = await pool.query(
        'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email',
        [input.name, input.email, passwordHash],
      );
      const token = await createSession(result.rows[0].id);
      return reply.code(201).send({ token, user: result.rows[0] });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return reply.code(409).send({ message: 'Email already exists' });
      }
      throw error;
    }
  });

  app.post('/auth/login', async (request, reply) => {
    const input = parseLoginInput(request.body);
    if (!input) {
      return reply.code(400).send({ message: 'Valid email and password are required' });
    }

    const result = await pool.query(
      'SELECT id, name, email, password_hash FROM users WHERE email = $1',
      [input.email],
    );
    const user = result.rows[0];
    if (!user || !(await verifyPassword(input.password, user.password_hash))) {
      return reply.code(401).send({ message: 'Invalid email or password' });
    }

    const token = await createSession(user.id);
    return reply.send({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  });

  app.post('/auth/logout', async (request, reply) => {
    const token = getBearerToken(request);
    if (!token) {
      return reply.code(401).send({ message: 'Authentication required' });
    }
    await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
    return reply.code(204).send();
  });

  app.get('/auth/me', async (request, reply) => {
    const token = getBearerToken(request);
    const user = token ? await getSessionUser(token) : null;
    if (!user) {
      return reply.code(401).send({ message: 'Authentication required' });
    }
    return user;
  });
}
