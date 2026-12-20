import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { ConvexError, v } from "convex/values";
import { requireAdmin, requireUser } from "./lib/rbac";
import { signPayload } from "./lib/hmac";
import { hasDateConflict, validateLoanDateRange } from "./lib/validation";

export const requestBorrow = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) throw new ConvexError("Tool not found.");
    if (tool.ownerId === borrower._id) {
      throw new ConvexError("You cannot borrow your own tool.");
    }
    if (tool.status !== "available") {
      throw new ConvexError("This tool is currently borrowed.");
    }

    const dateRange = validateLoanDateRange(args.startDate, args.endDate);
    if (!dateRange.ok) throw new ConvexError(dateRange.error);

    const existingLoans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", args.toolId))
      .collect();

    if (hasDateConflict(args.startDate, args.endDate, existingLoans)) {
      throw new ConvexError(
        "That tool is already reserved for the selected dates."
      );
    }

    const now = Date.now();
    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      lenderId: tool.ownerId,
      borrowerId: borrower._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      reminderCount: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.scheduler.runAfter(0, internal.loans.notifyN8nStatusChange, {
      loanId,
      event: "loan_requested",
    });

    return loanId;
  },
});

export const updateStatus = mutation({
  args: {
    loanId: v.id("loans"),
    status: v.union(
      v.literal("approved"),
      v.literal("declined"),
      v.literal("returned")
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) throw new ConvexError("Loan not found.");

    // Only the lender can approve, decline, or mark returned
    if (loan.lenderId !== user._id) {
      throw new ConvexError("Forbidden: Only the tool owner can update this request.");
    }

    await ctx.db.patch(loan._id, {
      status: args.status,
      updatedAt: Date.now(),
    });

    if (args.status === "approved") {
      await ctx.db.patch(loan.toolId, { status: "borrowed", updatedAt: Date.now() });
    } else if (args.status === "returned") {
      await ctx.db.patch(loan.toolId, { status: "available", updatedAt: Date.now() });
    }

    await ctx.scheduler.runAfter(0, internal.loans.notifyN8nStatusChange, {
      loanId: loan._id,
      event: `loan_${args.status}`,
    });
  },
});

export const listMyRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const tool = await ctx.db.get(loan.toolId);
        const lender = await ctx.db.get(loan.lenderId);
        const logs = await ctx.db
          .query("automationLogs")
          .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
          .order("desc")
          .take(3);
        return {
          ...loan,
          toolName: tool?.name ?? "Deleted Tool",
          lenderName: lender?.name ?? "Neighbor",
          recentActivity: logs,
        };
      })
    );
  },
});

export const listIncomingRequests = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .collect();

    return await Promise.all(
      loans.map(async (loan) => {
        const tool = await ctx.db.get(loan.toolId);
        const borrower = await ctx.db.get(loan.borrowerId);
        const logs = await ctx.db
          .query("automationLogs")
          .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
          .order("desc")
          .take(3);
        return {
          ...loan,
          toolName: tool?.name ?? "Deleted Tool",
          borrowerName: borrower?.name ?? "Neighbor",
          recentActivity: logs,
        };
      })
    );
  },
});

export const listAllAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").collect();
    return await Promise.all(
      loans.map(async (loan) => {
        const [tool, lender, borrower] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.lenderId),
          ctx.db.get(loan.borrowerId),
        ]);
        return {
          ...loan,
          toolName: tool?.name ?? "Deleted Tool",
          lenderName: lender?.name ?? "Unknown",
          borrowerName: borrower?.name ?? "Unknown",
        };
      })
    );
  },
});

// --- Internal functions for n8n automation ---

export const getNotificationPayload = internalQuery({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const loan = await ctx.db.get(args.loanId);
    if (!loan) return null;
    const [tool, lender, borrower] = await Promise.all([
      ctx.db.get(loan.toolId),
      ctx.db.get(loan.lenderId),
      ctx.db.get(loan.borrowerId),
    ]);
    // Data minimization: only send fields needed for notification
    return {
      loanId: loan._id,
      toolName: tool?.name ?? "Tool",
      status: loan.status,
      startDate: loan.startDate,
      endDate: loan.endDate,
      recipientEmail:
        loan.status === "pending" ? lender?.email ?? "" : borrower?.email ?? "",
      recipientName:
        loan.status === "pending" ? lender?.name ?? "" : borrower?.name ?? "",
    };
  },
});

export const notifyN8nStatusChange = internalAction({
  args: { loanId: v.id("loans"), event: v.string() },
  handler: async (ctx, args) => {
    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL;
    const secret = process.env.WEBHOOK_SECRET;
    if (!webhookUrl || !secret) return; // Skip silently in dev if n8n isn't configured yet

    const payloadData = await ctx.runQuery(internal.loans.getNotificationPayload, {
      loanId: args.loanId,
    });
    if (!payloadData) return;

    const body = JSON.stringify({
      event: args.event,
      timestamp: Date.now(),
      data: payloadData,
    });
    const signature = await signPayload(body, secret);

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-LendLoop-Signature": signature,
      },
      body,
    });

    await ctx.runMutation(internal.loans.recordAutomationLog, {
      loanId: args.loanId,
      eventType: args.event,
      idempotencyKey: `${args.event}:${args.loanId}:${Date.now()}`,
      status: res.ok ? "sent" : "failed",
      message: res.ok
        ? `Notification sent (${args.event})`
        : `Webhook failed with HTTP ${res.status}`,
    });
  },
});

export const getOverdueLoans = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, args) => {
    const approved = await ctx.db
      .query("loans")
      .withIndex("by_status_endDate", (q) =>
        q.eq("status", "approved").lt("endDate", args.today)
      )
      .collect();

    return await Promise.all(
      approved.map(async (loan) => {
        const [tool, borrower] = await Promise.all([
          ctx.db.get(loan.toolId),
          ctx.db.get(loan.borrowerId),
        ]);
        return {
          loanId: loan._id,
          toolName: tool?.name ?? "Tool",
          endDate: loan.endDate,
          borrowerName: borrower?.name ?? "Neighbor",
          borrowerEmail: borrower?.email ?? "",
          lastReminderSentAt: loan.lastReminderSentAt ?? null,
        };
      })
    );
  },
});

export const recordAutomationLog = internalMutation({
  args: {
    loanId: v.id("loans"),
    eventType: v.string(),
    idempotencyKey: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    // Idempotency check: prevent duplicate reminders on retries
    const existing = await ctx.db
      .query("automationLogs")
      .withIndex("by_idempotencyKey", (q) =>
        q.eq("idempotencyKey", args.idempotencyKey)
      )
      .unique();

    if (existing) {
      return { duplicate: true, logId: existing._id };
    }

    const now = Date.now();
    const logId = await ctx.db.insert("automationLogs", {
      loanId: args.loanId,
      eventType: args.eventType,
      idempotencyKey: args.idempotencyKey,
      status: args.status,
      message: args.message,
      createdAt: now,
    });

    if (args.eventType === "overdue_reminder" && args.status === "sent") {
      const loan = await ctx.db.get(args.loanId);
      if (loan) {
        await ctx.db.patch(loan._id, {
          lastReminderSentAt: now,
          reminderCount: loan.reminderCount + 1,
          updatedAt: now,
        });
      }
    }

    return { duplicate: false, logId };
  },
});