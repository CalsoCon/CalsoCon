'use client';

import { useEffect, useState, type FormEvent } from 'react';

type Field = {
  name: string;
  label: string;
  type?: string;
};

type Item = Record<string, unknown>;

type ResourceSectionProps = {
  title: string;
  endpoint: string;
  fields: Field[];
  token: string;
};

export function ResourceSection({ title, endpoint, fields, token }: ResourceSectionProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3001';

  async function load() {
    try {
      const response = await fetch(`${apiUrl}${endpoint}`);
      if (!response.ok) {
        throw new Error('Unable to load data');
      }
      setItems((await response.json()) as Item[]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to load data');
    }
  }

  useEffect(() => {
    void load();
  }, [endpoint]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    try {
      const response = await fetch(`${apiUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(values),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
            ? data.message
            : 'Request failed';
        throw new Error(errorMessage);
      }
      setValues({});
      await load();
      setMessage('Created');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Request failed');
    }
  }

  return (
    <section className="rounded border p-6">
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {message && <p className="mb-4 rounded bg-gray-100 p-3">{message}</p>}
      <form onSubmit={submit} className="mb-4 flex flex-col gap-3">
        {fields.map((field) => (
          <input
            key={field.name}
            className="rounded border p-2"
            placeholder={field.label}
            type={field.type ?? 'text'}
            value={values[field.name] ?? ''}
            onChange={(event) =>
              setValues((current) => ({ ...current, [field.name]: event.target.value }))
            }
            required
          />
        ))}
        <button className="rounded bg-black p-2 text-white" type="submit">
          Add {title}
        </button>
      </form>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={String(item.id)} className="break-all text-sm">
            {JSON.stringify(item)}
          </li>
        ))}
      </ul>
    </section>
  );
}
