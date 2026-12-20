import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifySignature } from "./lib/hmac";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();

http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.WEBHOOK_SECRET ?? "";
    const timestamp = request.headers.get("X-LendLoop-Timestamp") ?? "";
    const signature = request.headers.get("X-LendLoop-Signature");

    const valid = await verifySignature(`GET:/n8n/overdue-loans:${timestamp}`, signature, secret);
    if (!valid) {
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const loans = await ctx.runQuery(internal.loans.getOverdueLoans, { today });

    return new Response(JSON.stringify({ date: today, loans }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

http.route({
  path: "/n8n/reminder-sent",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.WEBHOOK_SECRET ?? "";
    const rawBody = await request.text();
    const signature = request.headers.get("X-LendLoop-Signature");

    const valid = await verifySignature(rawBody, signature, secret);
    if (!valid) {
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const body = JSON.parse(rawBody) as {
      loanId: Id<"loans">;
      idempotencyKey: string;
      status: "sent" | "failed";
      message?: string;
    };

    const result = await ctx.runMutation(internal.loans.recordAutomationLog, {
      loanId: body.loanId,
      eventType: "overdue_reminder",
      idempotencyKey: body.idempotencyKey,
      status: body.status,
      message: body.message ?? "Overdue reminder sent via n8n",
    });

    return new Response(JSON.stringify({ ok: true, ...result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;