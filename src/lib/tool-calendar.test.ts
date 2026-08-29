import { describe, expect, it } from "vitest";
import {
  collectConflicts,
  findNextAvailableStart,
  parseBusyWindowsInput,
  windowsOverlap,
} from "./tool-calendar";

describe("tool calendar", () => {
  const busyWindows = parseBusyWindowsInput([
    {
      start: "2026-08-29T10:00:00.000Z",
      end: "2026-08-29T11:00:00.000Z",
      label: "Existing appointment",
    },
  ]);

  it("uses half-open interval overlap semantics", () => {
    expect(
      windowsOverlap(
        new Date("2026-08-29T09:30:00.000Z"),
        new Date("2026-08-29T10:00:00.000Z"),
        busyWindows[0].start,
        busyWindows[0].end
      )
    ).toBe(false);
  });

  it("collects overlapping calendar windows", () => {
    const conflicts = collectConflicts(
      new Date("2026-08-29T10:30:00.000Z"),
      new Date("2026-08-29T11:30:00.000Z"),
      busyWindows
    );
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].label).toBe("Existing appointment");
  });

  it("finds the next valid 15-minute start", () => {
    const next = findNextAvailableStart(
      new Date("2026-08-29T09:45:00.000Z"),
      30,
      busyWindows
    );
    expect(next?.toISOString()).toBe("2026-08-29T11:00:00.000Z");
  });
});
