export type ConventionInput = {
  name: string;
  slug: string;
};

export type RegistrationInput = {
  conventionId: string;
  attendeeName: string;
  email: string;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

function normalizeEmail(email: unknown) {
  if (typeof email !== 'string') {
    return null;
  }
  const normalized = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? normalized : null;
}

export function parseConventionInput(body: unknown): ConventionInput | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const { name, slug } = body as Record<string, unknown>;
  if (typeof name !== 'string' || typeof slug !== 'string') {
    return null;
  }

  const trimmedName = name.trim();
  const normalizedSlug = slug.trim().toLowerCase();
  if (!trimmedName || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
    return null;
  }

  return { name: trimmedName, slug: normalizedSlug };
}

export function parseRegistrationInput(body: unknown): RegistrationInput | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const { conventionId, attendeeName, email } = body as Record<string, unknown>;
  if (
    typeof conventionId !== 'string' ||
    typeof attendeeName !== 'string' ||
    typeof email !== 'string'
  ) {
    return null;
  }

  const trimmedConventionId = conventionId.trim();
  const trimmedAttendeeName = attendeeName.trim();
  const normalizedEmail = normalizeEmail(email);
  if (!trimmedConventionId || !trimmedAttendeeName || !normalizedEmail) {
    return null;
  }

  return {
    conventionId: trimmedConventionId,
    attendeeName: trimmedAttendeeName,
    email: normalizedEmail,
  };
}

export function parseRegisterInput(body: unknown): RegisterInput | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const { name, email, password } = body as Record<string, unknown>;
  if (typeof name !== 'string' || typeof password !== 'string') {
    return null;
  }

  const trimmedName = name.trim();
  const normalizedEmail = normalizeEmail(email);
  if (!trimmedName || !normalizedEmail || password.length < 8) {
    return null;
  }

  return { name: trimmedName, email: normalizedEmail, password };
}

export function parseLoginInput(body: unknown): LoginInput | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  const { email, password } = body as Record<string, unknown>;
  if (typeof password !== 'string') {
    return null;
  }

  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !password) {
    return null;
  }

  return { email: normalizedEmail, password };
}
