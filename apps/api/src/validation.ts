export type ConventionInput = {
  name: string;
  slug: string;
};

export type RegistrationInput = {
  conventionId: string;
  attendeeName: string;
  email: string;
};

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
  const normalizedEmail = email.trim().toLowerCase();
  if (
    !trimmedConventionId ||
    !trimmedAttendeeName ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return null;
  }

  return {
    conventionId: trimmedConventionId,
    attendeeName: trimmedAttendeeName,
    email: normalizedEmail,
  };
}
