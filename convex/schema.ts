import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const TOOL_CATEGORIES = [
  "power_tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "other",
] as const;

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("user"), v.literal("admin")),
    isTrustedLender: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_email", ["email"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.union(
      v.literal("new"),
      v.literal("good"),
      v.literal("fair")
    ),
    description: v.string(),
    status: v.union(v.literal("available"), v.literal("borrowed")),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"])
    .index("by_status", ["status"]),

  loans: defineTable({
    toolId: v.id("tools"),
    lenderId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(), // YYYY-MM-DD
    endDate: v.string(),   // YYYY-MM-DD
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned")
    ),
    lastReminderSentAt: v.optional(v.number()),
    reminderCount: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_tool", ["toolId"])
    .index("by_lender", ["lenderId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_status_endDate", ["status", "endDate"]),

  automationLogs: defineTable({
    loanId: v.id("loans"),
    eventType: v.string(), // e.g., "request_notification", "overdue_reminder"
    idempotencyKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    message: v.string(),
    createdAt: v.number(),
  })
    .index("by_loan", ["loanId"])
    .index("by_idempotencyKey", ["idempotencyKey"]),
});