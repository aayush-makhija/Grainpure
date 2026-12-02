type LogLevel = "info" | "warn" | "error";

export function structuredLog(
  level: LogLevel,
  event: string,
  details: Record<string, unknown> = {},
) {
  const entry = { level, event, timestamp: new Date().toISOString(), ...details };
  if (level === "error") console.error(JSON.stringify(entry));
  else if (level === "warn") console.warn(JSON.stringify(entry));
  else console.info(JSON.stringify(entry));
}
