import { randomUUID } from "node:crypto";

export function createDispatchNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  return `DP-${stamp}-${randomUUID().slice(0, 8).toUpperCase()}`;
}
