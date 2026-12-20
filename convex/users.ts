import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser, requireAdmin } from "./lib/rbac";

export const syncUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    const name = identity.name ?? identity.nickname ?? "Neighbor";
    const email = identity.email ?? "";

    if (existing) {
      if (existing.name !== name || existing.email !== email) {
        await ctx.db.patch(existing._id, { name, email });
      }
      return existing._id;
    }

    // Make the very first user (or configured ADMIN_EMAIL) an admin for easy testing
    const anyUser = await ctx.db.query("users").first();
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
    const isAdmin = !anyUser || (adminEmail && email.toLowerCase() === adminEmail);

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name,
      email,
      role: isAdmin ? "admin" : "user",
      isTrustedLender: false,
      createdAt: Date.now(),
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    return await getCurrentUser(ctx);
  },
});

export const listAllUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("users").collect();
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    isTrustedLender: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch(args.userId, { isTrustedLender: args.isTrustedLender });
  },
});