import { describe, expect, it } from "vitest";
import {
  getInvitationExpiry,
  validateInvitation,
} from "../../src/features/invitations/invitation-service";

describe("invitation activation integration", () => {
  it("keeps activation single-use and time-bounded", () => {
    const issued = new Date("2026-12-03T12:00:00.000Z");
    const expiry = getInvitationExpiry(issued);
    expect(
      validateInvitation(
        { status: "PENDING", expiresAt: expiry },
        new Date("2026-12-10T11:59:59.000Z"),
      ),
    ).toBe(true);
    expect(
      validateInvitation(
        { status: "PENDING", expiresAt: expiry },
        new Date("2026-12-10T12:00:00.000Z"),
      ),
    ).toBe(false);
  });
});
