import { Worker } from 'bullmq';
import { Redis } from 'ioredis';

const connectionString = process.env.REDIS_URL;
if (!connectionString) {
  throw new Error('REDIS_URL is required');
}

const connection = new Redis(connectionString, { maxRetriesPerRequest: null });
const worker = new Worker(
  'registrations',
  async (job) => {
    if (job.name === 'registration.created') {
      console.log(`Processed registration ${job.data.registrationId}`);
    }
  },
  { connection },
);

worker.on('completed', (job) => console.log(`Completed ${job.id}`));
worker.on('failed', (job, error) => console.error(`Failed ${job?.id}`, error));

async function shutdown() {
  await worker.close();
  await connection.quit();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
