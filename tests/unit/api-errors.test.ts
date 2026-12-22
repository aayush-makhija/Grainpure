import { describe, expect, it } from "vitest";
import { apiError } from "../../src/lib/api-errors";

describe("shared API errors", () => {
  it.each([
    ["VALIDATION_ERROR", 400],
    ["PERMISSION_DENIED", 403],
    ["CONFLICT", 409],
    ["NOT_FOUND", 404],
    ["INVALID_STATE", 422],
    ["INTERNAL_ERROR", 500],
  ] as const)("maps %s to HTTP %i and preserves safe field errors", async (code, status) => {
    const response = apiError(code, "Request could not be completed", { email: ["Invalid"] });
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toEqual({
      error: {
        code,
        message: "Request could not be completed",
        fieldErrors: { email: ["Invalid"] },
      },
    });
  });
});
