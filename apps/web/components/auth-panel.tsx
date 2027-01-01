'use client';

import { useState, type FormEvent } from 'react';

type AuthPanelProps = {
  token: string;
  onTokenChange: (token: string) => void;
};

export function AuthPanel({ token, onTokenChange }: AuthPanelProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3001';

  async function authenticate(mode: 'login' | 'register') {
    setMessage('');
    try {
      const response = await fetch(`${apiUrl}/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mode === 'register' ? { name, email, password } : { email, password }),
      });
      const data: unknown = await response.json();
      if (!response.ok) {
        const errorMessage =
          typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
            ? data.message
            : 'Authentication failed';
        throw new Error(errorMessage);
      }
      const nextToken =
        typeof data === 'object' && data !== null && 'token' in data && typeof data.token === 'string'
          ? data.token
          : null;
      if (!nextToken) {
        throw new Error('No token returned');
      }
      localStorage.setItem('calso-con-token', nextToken);
      onTokenChange(nextToken);
      setMessage(mode === 'login' ? 'Logged in' : 'Account created');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed');
    }
  }

  async function logout() {
    await fetch(`${apiUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    localStorage.removeItem('calso-con-token');
    onTokenChange('');
    setMessage('Logged out');
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate('login');
  }

  return (
    <section className="rounded border p-6">
      <h2 className="mb-4 text-xl font-semibold">Account</h2>
      {message && <p className="mb-4 rounded bg-gray-100 p-3">{message}</p>}
      {token ? (
        <div className="flex items-center gap-3">
          <p>Authenticated</p>
          <button className="rounded border p-2" type="button" onClick={() => void logout()}>
            Logout
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            className="rounded border p-2"
            placeholder="Name (register only)"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <input
            className="rounded border p-2"
            placeholder="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <input
            className="rounded border p-2"
            placeholder="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <div className="flex gap-3">
            <button className="rounded bg-black p-2 text-white" type="submit">
              Login
            </button>
            <button
              className="rounded border p-2"
              type="button"
              onClick={() => void authenticate('register')}
            >
              Register
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
