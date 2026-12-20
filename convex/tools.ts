import { mutation, query } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { assertOwnerOrAdmin, requireUser } from "./lib/rbac";
import { normalizeToolInput } from "./lib/validation";
import { toPublicTool } from "./lib/publicTools";

// Public query: read-only, available tools only, NO owner details (data minimization)
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .collect();

    return tools.map(toPublicTool);
  },
});

// Authenticated query: all tools, filterable by category, with Trusted Lender badge
export const listAll = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireUser(ctx);

    const tools = args.category && args.category !== "all"
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
          .collect()
      : await ctx.db.query("tools").collect();

    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        return {
          ...tool,
          ownerName: owner?.name ?? "Neighbor",
          ownerIsTrusted: owner?.isTrustedLender ?? false,
        };
      })
    );
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.union(v.literal("new"), v.literal("good"), v.literal("fair")),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const input = normalizeToolInput(args);
    if (!input.ok) throw new ConvexError(input.error);

    const now = Date.now();
    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name: input.value.name,
      category: input.value.category,
      condition: args.condition,
      description: input.value.description,
      status: "available",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.union(v.literal("new"), v.literal("good"), v.literal("fair")),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new ConvexError("Tool not found.");

    // Regular users can only edit their own listings
    if (tool.ownerId !== user._id) {
      throw new ConvexError("Forbidden: You can only edit your own listings.");
    }

    const input = normalizeToolInput(args);
    if (!input.ok) throw new ConvexError(input.error);

    await ctx.db.patch(args.toolId, {
      name: input.value.name,
      category: input.value.category,
      condition: args.condition,
      description: input.value.description,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new ConvexError("Tool not found.");

    // Owners can delete their own; admins can remove any listing
    assertOwnerOrAdmin(user, tool.ownerId, "tool listing");

    await ctx.db.delete(args.toolId);
  },
});