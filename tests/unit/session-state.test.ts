import { describe, expect, it, vi } from "vitest";
import { refreshSessionToken } from "../../src/auth/session-state";

describe("session account activation", () => {
  it("rejects a token issued before account deactivation", async () => {
    const findAccount = vi.fn().mockResolvedValue({
      id: "user-1",
      role: "BROKER",
      active: false,
    });

    const refreshed = await refreshSessionToken(
      { sub: "user-1", role: "BROKER", active: true },
      undefined,
      findAccount,
    );

    expect(refreshed.active).toBe(false);
    expect(findAccount).toHaveBeenCalledWith("user-1");
  });
});
