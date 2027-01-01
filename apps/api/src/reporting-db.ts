import mysql from 'mysql2/promise';

const connectionString = process.env.MYSQL_URL;
export const reportingPool = connectionString ? mysql.createPool(connectionString) : null;

export async function migrateReporting() {
  const pool = reportingPool;
  if (!pool) {
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS registration_events (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      convention_id VARCHAR(36) NOT NULL,
      attendee_name VARCHAR(255) NOT NULL,
      email VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

export async function recordRegistration(input: {
  conventionId: string;
  attendeeName: string;
  email: string;
}) {
  const pool = reportingPool;
  if (!pool) {
    return;
  }

  await pool.execute(
    'INSERT INTO registration_events (convention_id, attendee_name, email) VALUES (?, ?, ?)',
    [input.conventionId, input.attendeeName, input.email],
  );
}

export async function getReportingSummary() {
  const pool = reportingPool;
  if (!pool) {
    return { enabled: false, count: 0, registrations: [] };
  }

  const [countResult] = await pool.query('SELECT COUNT(*) AS count FROM registration_events');
  const countRows = countResult as Array<{ count: number }>;
  const [registrationResult] = await pool.query(
    'SELECT id, convention_id, attendee_name, email, created_at FROM registration_events ORDER BY created_at DESC LIMIT 20',
  );
  const registrations = registrationResult as Array<Record<string, unknown>>;

  return {
    enabled: true,
    count: countRows[0]?.count ?? 0,
    registrations,
  };
}

export async function closeReportingDatabase() {
  if (reportingPool) {
    await reportingPool.end();
  }
}
