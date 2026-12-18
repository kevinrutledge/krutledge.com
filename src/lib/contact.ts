import { z } from "zod";

// Keeps personal email addresses out of public Git history while allowing
// local builds, CI, and public forks to run without private env files.
export const DEFAULT_CONTACT_EMAIL = "hello@example.com";

const ContactEmailSchema = z.email();

export function resolveContactEmail(rawValue: string | undefined): string {
  const trimmed = rawValue?.trim() ?? "";
  if (!trimmed) {
    return DEFAULT_CONTACT_EMAIL;
  }

  const parsed = ContactEmailSchema.safeParse(trimmed);
  if (!parsed.success) {
    throw new Error(`Invalid NEXT_PUBLIC_CONTACT_EMAIL value: "${trimmed}"`);
  }

  return parsed.data;
}

export const CONTACT_EMAIL = resolveContactEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL);

export const CONTACT_MAILTO = `mailto:${CONTACT_EMAIL}`;
