import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifySignature, verifySignedRequest } from "./lib/hmac";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();

type ReminderStatus = "sent" | "failed";

type ReminderPayload = {
  loanId: string;
  idempotencyKey: string;
  status: ReminderStatus;
  message: string;
};

function parseReminderPayload(rawBody: string): ReminderPayload | null {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null) return null;

  const body = parsed as Partial<ReminderPayload>;

  if (
    typeof body.loanId !== "string" ||
    !/^\S{1,100}$/.test(body.loanId)
  ) {
    return null;
  }

  if (
    typeof body.idempotencyKey !== "string" ||
    body.idempotencyKey.length < 1 ||
    body.idempotencyKey.length > 200
  ) {
    return null;
  }

  if (body.status !== "sent" && body.status !== "failed") return null;

  const message = body.message ?? "Overdue reminder sent via n8n";

  if (typeof message !== "string" || message.length > 500) return null;

  return {
    loanId: body.loanId,
    idempotencyKey: body.idempotencyKey,
    status: body.status,
    message,
  };
}

http.route({
  path: "/n8n/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const secret = process.env.WEBHOOK_SECRET ?? "";
    const timestamp = request.headers.get("X-LendLoop-Timestamp");
    const signature = request.headers.get("X-LendLoop-Signature");

    const valid = await verifySignedRequest(
      `GET:/n8n/overdue-loans:${timestamp ?? ""}`,
      signature,
      secret,
      timestamp
    );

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

    const payload = parseReminderPayload(rawBody);
    if (!payload) {
      return new Response(JSON.stringify({ error: "Invalid request payload" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const result = await ctx.runMutation(internal.loans.recordAutomationLog, {
      loanId: payload.loanId as Id<"loans">,
      eventType: "overdue_reminder",
      idempotencyKey: payload.idempotencyKey,
      status: payload.status,
      message: payload.message,
    });

    return new Response(JSON.stringify({ ok: true, ...result }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;