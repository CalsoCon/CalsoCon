import { Queue } from 'bullmq';
import { Redis } from 'ioredis';

const connectionString = process.env.REDIS_URL;
const connection = connectionString
  ? new Redis(connectionString, { maxRetriesPerRequest: null })
  : null;

export const registrationQueue = connection
  ? new Queue('registrations', { connection })
  : null;

export async function enqueueRegistrationCreated(input: {
  registrationId: string;
  conventionId: string;
}) {
  if (!registrationQueue) {
    return;
  }
  await registrationQueue.add('registration.created', input);
}

export async function closeJobs() {
  if (registrationQueue) {
    await registrationQueue.close();
  }
  connection?.disconnect();
}
