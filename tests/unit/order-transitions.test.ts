import { describe, expect, it, vi } from "vitest";
import {
  assertReviewRevision,
  canTransitionOrder,
  recordStatusTransition,
  transitionOrder,
} from "@/src/features/orders/order-transitions";

describe("order status transitions", () => {
  it("allows submit, approve, reject, rejected resubmission, and pending cancellation", () => {
    expect(transitionOrder("DRAFT", "PENDING_APPROVAL")).toBe("PENDING_APPROVAL");
    expect(transitionOrder("PENDING_APPROVAL", "APPROVED")).toBe("APPROVED");
    expect(transitionOrder("PENDING_APPROVAL", "REJECTED")).toBe("REJECTED");
    expect(transitionOrder("REJECTED", "PENDING_APPROVAL")).toBe("PENDING_APPROVAL");
    expect(transitionOrder("PENDING_APPROVAL", "CANCELLED")).toBe("CANCELLED");
  });

  it("rejects approval from draft, repeated decisions, and cancellation after approval", () => {
    expect(canTransitionOrder("DRAFT", "APPROVED")).toBe(false);
    expect(() => transitionOrder("DRAFT", "APPROVED")).toThrow("INVALID_STATE");
    expect(() => transitionOrder("APPROVED", "REJECTED")).toThrow("INVALID_STATE");
    expect(() => transitionOrder("APPROVED", "CANCELLED")).toThrow("INVALID_STATE");
  });

  it("allows warehouse completion and reversal after approval", () => {
    expect(transitionOrder("APPROVED", "COMPLETED")).toBe("COMPLETED");
    expect(transitionOrder("COMPLETED", "APPROVED")).toBe("APPROVED");
    expect(canTransitionOrder("COMPLETED", "REJECTED")).toBe(false);
  });

  it("appends a status record only after a valid transition", () => {
    const append = vi.fn((previousStatus: string, newStatus: string) => ({
      previousStatus,
      newStatus,
    }));
    expect(recordStatusTransition("PENDING_APPROVAL", "APPROVED", append)).toEqual({
      previousStatus: "PENDING_APPROVAL",
      newStatus: "APPROVED",
    });
    expect(append).toHaveBeenCalledTimes(1);
    expect(() => recordStatusTransition("DRAFT", "APPROVED", append)).toThrow("INVALID_STATE");
    expect(append).toHaveBeenCalledTimes(1);
  });

  it("rejects decisions made from an outdated order review revision", () => {
    expect(() => assertReviewRevision(4, 4)).not.toThrow();
    expect(() => assertReviewRevision(5, 4)).toThrow("STALE_REVIEW");
  });
});
