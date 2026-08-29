import { describe, expect, it } from "vitest";
import {
  isCallStatus,
  isInboundCallStatus,
  isLikelyPhoneNumber,
  isValidStatusTransition,
  parseDateInput,
  toCallablePhoneNumber,
} from "./validation";

describe("validation", () => {
  it("accepts only supported call and inbound statuses", () => {
    expect(isCallStatus("pending")).toBe(true);
    expect(isCallStatus("queued")).toBe(false);
    expect(isInboundCallStatus("missed")).toBe(true);
    expect(isInboundCallStatus("pending")).toBe(false);
  });

  it("enforces the scheduled-call state machine", () => {
    expect(isValidStatusTransition("pending", "dispatching")).toBe(true);
    expect(isValidStatusTransition("pending", "completed")).toBe(false);
    expect(isValidStatusTransition("completed", "pending")).toBe(false);
  });

  it("normalizes callable phone numbers", () => {
    expect(isLikelyPhoneNumber("+49 151 67153225")).toBe(true);
    expect(toCallablePhoneNumber("tel: 0049 151 67153225 ext. 9")).toBe(
      "+49 151 67153225"
    );
    expect(toCallablePhoneNumber("not-a-phone")).toBeNull();
  });

  it("rejects invalid dates", () => {
    expect(parseDateInput("2026-08-29T12:00:00Z")?.toISOString()).toBe(
      "2026-08-29T12:00:00.000Z"
    );
    expect(parseDateInput("not-a-date")).toBeNull();
  });
});
