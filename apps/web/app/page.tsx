'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AuthPanel } from '../components/auth-panel';
import { ResourceSection } from '../components/resource-section';

type Convention = {
  id: string;
  name: string;
  slug: string;
};

type Registration = {
  id: string;
  convention_id: string;
  attendee_name: string;
  email: string;
};

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3001';

async function request<T>(path: string, init?: RequestInit, token?: string): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  const data: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : 'Request failed';
    throw new Error(message);
  }
  return data as T;
}

export default function Home() {
  const [conventions, setConventions] = useState<Convention[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [conventionName, setConventionName] = useState('');
  const [slug, setSlug] = useState('');
  const [conventionId, setConventionId] = useState('');
  const [attendeeName, setAttendeeName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [token, setToken] = useState('');

  async function load() {
    try {
      const [nextConventions, nextRegistrations] = await Promise.all([
        request<Convention[]>('/conventions'),
        request<Registration[]>('/registrations'),
      ]);
      setConventions(nextConventions);
      setRegistrations(nextRegistrations);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load data');
    }
  }

  useEffect(() => {
    void load();
    const storedToken = localStorage.getItem('calso-con-token');
    if (storedToken) {
      setToken(storedToken);
    }
  }, []);

  async function createConvention(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    try {
      await request<Convention>('/conventions', {
        method: 'POST',
        body: JSON.stringify({ name: conventionName, slug }),
      }, token);
      setConventionName('');
      setSlug('');
      await load();
      setMessage('Convention created');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create convention');
    }
  }

  async function createRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    try {
      await request<Registration>('/registrations', {
        method: 'POST',
        body: JSON.stringify({ conventionId, attendeeName, email }),
      }, token);
      setAttendeeName('');
      setEmail('');
      await load();
      setMessage('Registration created');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to create registration');
    }
  }

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 p-8">
      <header>
        <h1 className="text-3xl font-bold">CalsoCon</h1>
        <p className="mt-2 text-gray-600">Multi-convention registration and management</p>
      </header>

      <AuthPanel token={token} onTokenChange={setToken} />

      {message && <p className="rounded bg-gray-100 p-3">{message}</p>}

      <section className="rounded border p-6">
        <h2 className="mb-4 text-xl font-semibold">Create convention</h2>
        <form onSubmit={createConvention} className="flex flex-col gap-3">
          <input
            className="rounded border p-2"
            placeholder="Convention name"
            value={conventionName}
            onChange={(event) => setConventionName(event.target.value)}
            required
          />
          <input
            className="rounded border p-2"
            placeholder="slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            required
          />
          <button className="rounded bg-black p-2 text-white" type="submit">
            Create convention
          </button>
        </form>
      </section>

      <section className="rounded border p-6">
        <h2 className="mb-4 text-xl font-semibold">Register attendee</h2>
        <form onSubmit={createRegistration} className="flex flex-col gap-3">
          <select
            className="rounded border p-2"
            value={conventionId}
            onChange={(event) => setConventionId(event.target.value)}
            required
          >
            <option value="">Select convention</option>
            {conventions.map((convention) => (
              <option key={convention.id} value={convention.id}>
                {convention.name}
              </option>
            ))}
          </select>
          <input
            className="rounded border p-2"
            placeholder="Attendee name"
            value={attendeeName}
            onChange={(event) => setAttendeeName(event.target.value)}
            required
          />
          <input
            className="rounded border p-2"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <button className="rounded bg-black p-2 text-white" type="submit">
            Register attendee
          </button>
        </form>
      </section>

      <section className="rounded border p-6">
        <h2 className="mb-4 text-xl font-semibold">Conventions</h2>
        <ul className="flex flex-col gap-2">
          {conventions.map((convention) => (
            <li key={convention.id}>
              {convention.name} ({convention.slug})
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded border p-6">
        <h2 className="mb-4 text-xl font-semibold">Registrations</h2>
        <ul className="flex flex-col gap-2">
          {registrations.map((registration) => (
            <li key={registration.id}>
              {registration.attendee_name} — {registration.email}
            </li>
          ))}
        </ul>
      </section>
      <ResourceSection
        title="Vendors"
        endpoint="/vendors"
        token={token}
        fields={[
          { name: 'convention_id', label: 'Convention ID' },
          { name: 'business_name', label: 'Business name' },
          { name: 'email', label: 'Email', type: 'email' },
        ]}
      />
      <ResourceSection
        title="Volunteers"
        endpoint="/volunteers"
        token={token}
        fields={[
          { name: 'convention_id', label: 'Convention ID' },
          { name: 'name', label: 'Name' },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'shift', label: 'Shift' },
        ]}
      />
      <ResourceSection
        title="Badge designs"
        endpoint="/badge_designs"
        token={token}
        fields={[
          { name: 'convention_id', label: 'Convention ID' },
          { name: 'name', label: 'Design name' },
          { name: 'layout', label: 'Layout' },
        ]}
      />
      <ResourceSection
        title="Check-ins"
        endpoint="/check_ins"
        token={token}
        fields={[{ name: 'registration_id', label: 'Registration ID' }]}
      />
      <ResourceSection
        title="Orders"
        endpoint="/orders"
        token={token}
        fields={[
          { name: 'convention_id', label: 'Convention ID' },
          { name: 'registration_id', label: 'Registration ID' },
          { name: 'amount', label: 'Amount', type: 'number' },
        ]}
      />
    </main>
  );
}
