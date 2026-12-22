import { describe, expect, it } from "vitest";
import { auditDetails, redactSensitive } from "../../src/lib/audit-log";

describe("audit redaction", () => {
  it("redacts passwordHash and tokenHash fields", () => {
    expect(
      redactSensitive({ passwordHash: "credential-secret", tokenHash: "invitation-secret" }),
    ).toEqual({ passwordHash: "[REDACTED]", tokenHash: "[REDACTED]" });

    const details = auditDetails({
      passwordHash: "credential-secret",
      tokenHash: "invitation-secret",
    });
    expect(details).not.toContain("credential-secret");
    expect(details).not.toContain("invitation-secret");
  });

  it("redacts nested credentials, session values, and common secret aliases", () => {
    const safe = redactSensitive({
      metadata: { refreshToken: "refresh-value", cookie: "session-cookie", api_key: "key-value" },
      contact: { name: "Visible" },
    });
    expect(safe).toEqual({
      metadata: { refreshToken: "[REDACTED]", cookie: "[REDACTED]", api_key: "[REDACTED]" },
      contact: { name: "Visible" },
    });
  });
});
