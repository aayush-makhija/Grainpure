import { describe, expect, it } from "vitest";
import {
  getInvitationExpiry,
  validateInvitation,
} from "../../src/features/invitations/invitation-service";

describe("invitation lifecycle", () => {
  it("expires unused invitations after seven days", () => {
    const issuedAt = new Date("2026-12-03T10:00:00.000Z");
    expect(getInvitationExpiry(issuedAt).toISOString()).toBe("2026-12-10T10:00:00.000Z");
  });

  it("rejects expired, revoked, and used invitations", () => {
    const now = new Date("2026-12-03T10:00:00.000Z");
    expect(
      validateInvitation(
        { status: "EXPIRED", expiresAt: new Date("2026-12-04T10:00:00.000Z") },
        now,
      ),
    ).toBe(false);
    expect(
      validateInvitation(
        { status: "REVOKED", expiresAt: new Date("2026-12-04T10:00:00.000Z") },
        now,
      ),
    ).toBe(false);
    expect(
      validateInvitation({ status: "USED", expiresAt: new Date("2026-12-04T10:00:00.000Z") }, now),
    ).toBe(false);
  });

  it("accepts a pending unexpired invitation", () => {
    expect(
      validateInvitation(
        { status: "PENDING", expiresAt: new Date("2026-12-04T10:00:00.000Z") },
        new Date("2026-12-03T10:00:00.000Z"),
      ),
    ).toBe(true);
  });
});
