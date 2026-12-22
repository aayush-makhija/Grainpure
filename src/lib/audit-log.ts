const REDACTED_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "tokenhash",
  "secret",
  "authorization",
  "cookie",
  "session",
  "access_token",
  "refresh_token",
  "id_token",
  "api_key",
  "private_key",
  "creditcard",
  "cardnumber",
  "cvv",
  "ssn",
]);

const SENSITIVE_KEY_PARTS = ["password", "token", "secret", "authorization", "cookie", "session"];

export function redactSensitive(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => [
      key,
      isSensitiveKey(key) ? "[REDACTED]" : redactSensitive(nested),
    ]),
  );
}

function isSensitiveKey(key: string) {
  const normalized = key.toLowerCase().replace(/[-\s]/g, "_");
  return (
    REDACTED_KEYS.has(normalized) || SENSITIVE_KEY_PARTS.some((part) => normalized.includes(part))
  );
}

export function auditDetails(details: Record<string, unknown>) {
  return JSON.stringify(redactSensitive(details));
}
