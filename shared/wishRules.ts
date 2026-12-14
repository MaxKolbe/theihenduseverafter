/**
 * Validation rules for a guest wish (setup.md §9.6), shared by the API (the real
 * check) and the form (instant feedback only). Lengths count characters (code
 * points), matching SQLite's length() used in the database constraints.
 */
export const NAME_MAX = 60;
export const MESSAGE_MAX = 500;

export type WishField = "name" | "message";
export type FieldErrors = Partial<Record<WishField | "turnstile", string>>;

/** Zero-width joiner: invisible, but it holds emoji like 👨‍👩‍👧 together, so it is kept. */
const ZWJ = "‍";

/** Number of characters (code points). */
export function charCount(text: string): number {
  return [...text].length;
}

/** Name: control and invisible formatting characters removed (except the emoji joiner), whitespace collapsed, trimmed. */
export function normalizeName(raw: string): string {
  return raw
    .replace(/[\p{Cc}\p{Cf}]/gu, (ch) => (ch === ZWJ ? ch : " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** Message: line breaks kept (at most one blank line in a row), other control characters removed, trimmed. */
export function normalizeMessage(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/[\p{Cc}\p{Cf}]/gu, (ch) => (ch === "\n" || ch === ZWJ ? ch : ""))
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Checks already-normalized values. Returns an empty object when both are valid. */
export function validateWishFields(name: string, message: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!name) errors.name = "Please enter your name.";
  else if (charCount(name) > NAME_MAX) errors.name = `Please keep your name to ${NAME_MAX} characters or fewer.`;
  if (!message) errors.message = "Please write a message.";
  else if (charCount(message) > MESSAGE_MAX) errors.message = `Please keep your message to ${MESSAGE_MAX} characters or fewer.`;
  return errors;
}
