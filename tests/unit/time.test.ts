import { it, expect } from "vitest";
import { countdown } from "../../lib/time";
import { left, windowMs } from "../../lib/model";
it("formats boundaries without negative time", () => {
  expect(countdown(left(null, 0))).toBe("End date unknown");
  expect(countdown(-1)).toBe("Ended");
  expect(countdown(windowMs - 1)).toBe("47:59:59 left");
  expect(countdown(left("1970-01-01T02:00:01+02:00", 0))).toBe("00:00:01 left");
});
