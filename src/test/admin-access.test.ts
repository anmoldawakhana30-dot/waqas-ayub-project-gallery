import { describe, expect, it } from "vitest";

import { hasCurrentAdminSession } from "@/lib/admin-access";

describe("admin session access", () => {
  it("accepts an unlocked session at the current password version", () => {
    expect(hasCurrentAdminSession({ unlocked: true, passwordVersion: 0 }, 0)).toBe(true);
  });

  it("rejects locked sessions", () => {
    expect(hasCurrentAdminSession({ unlocked: false, passwordVersion: 0 }, 0)).toBe(false);
  });

  it("rejects sessions made stale by a password change", () => {
    expect(hasCurrentAdminSession({ unlocked: true, passwordVersion: 0 }, 1)).toBe(false);
  });
});