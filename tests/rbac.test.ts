import { describe, expect, it, vi } from "vitest";
import type { MutationCtx } from "../convex/_generated/server";
import type { Doc, Id } from "../convex/_generated/dataModel";
import {
  assertOwnerOrAdmin,
  getCurrentUser,
  requireAdmin,
  requireUser,
} from "../convex/lib/rbac";

const ownerId = "user_owner" as Id<"users">;
const adminId = "user_admin" as Id<"users">;
const otherId = "user_other" as Id<"users">;

function makeUser(overrides: Partial<Doc<"users">> = {}): Doc<"users"> {
  return {
    _id: ownerId,
    _creationTime: 0,
    clerkId: "clerk_owner",
    name: "Owner",
    email: "owner@example.com",
    role: "user",
    isTrustedLender: false,
    createdAt: 0,
    ...overrides,
  };
}

function createCtx(
  user: Doc<"users"> | null,
  clerkId?: string | null
): MutationCtx {
  const subject =
    clerkId === null ? null : clerkId ?? user?.clerkId ?? null;
  const identity = subject ? { subject } : null;

  const db = {
    query: vi.fn(() => ({
      withIndex: vi.fn(() => ({
        unique: async () =>
          user && user.clerkId === subject ? user : null,
      })),
    })),
  };

  return {
    auth: { getUserIdentity: async () => identity },
    db,
  } as unknown as MutationCtx;
}

describe("getCurrentUser", () => {
  it("returns the user for a valid identity", async () => {
    const user = makeUser();

    await expect(getCurrentUser(createCtx(user))).resolves.toEqual(user);
  });

  it("returns null without an identity", async () => {
    await expect(getCurrentUser(createCtx(null))).resolves.toBeNull();
  });

  it("returns null when the identity has no user record", async () => {
    await expect(
      getCurrentUser(createCtx(makeUser(), "clerk_unknown"))
    ).resolves.toBeNull();
  });
});

describe("requireUser", () => {
  it("throws when signed out", async () => {
    await expect(requireUser(createCtx(null))).rejects.toThrow(
      "Unauthorized: Please sign in."
    );
  });

  it("returns the authenticated user", async () => {
    const user = makeUser();

    await expect(requireUser(createCtx(user))).resolves.toEqual(user);
  });
});

describe("requireAdmin", () => {
  it("rejects members with a forbidden error", async () => {
    await expect(requireAdmin(createCtx(makeUser()))).rejects.toThrow(
      "Forbidden: Admin access required."
    );
  });

  it("allows admins", async () => {
    const admin = makeUser({
      _id: adminId,
      clerkId: "clerk_admin",
      role: "admin",
    });

    await expect(requireAdmin(createCtx(admin))).resolves.toEqual(admin);
  });
});

describe("assertOwnerOrAdmin", () => {
  it("allows the owner", () => {
    expect(() => assertOwnerOrAdmin(makeUser(), ownerId)).not.toThrow();
  });

  it("allows admins for any resource", () => {
    const admin = makeUser({
      _id: adminId,
      clerkId: "clerk_admin",
      role: "admin",
    });

    expect(() => assertOwnerOrAdmin(admin, otherId, "tool listing")).not.toThrow();
  });

  it("rejects non-owners with a resource-specific message", () => {
    expect(() =>
      assertOwnerOrAdmin(makeUser(), otherId, "tool listing")
    ).toThrow(
      "Forbidden: You do not have permission to modify this tool listing."
    );
  });
});