import { describe, expect, it } from "vitest";
import {
  MAX_TIMESTAMP_SKEW_MS,
  parseTimestamp,
  signPayload,
  verifySignedRequest,
  verifySignature,
  verifyTimestamp,
  timingSafeEqual,
} from "../convex/lib/hmac";

const SECRET = "test-secret-value";

describe("HMAC signing and verification", () => {
  it("verifies a valid signature", async () => {
    const payload = JSON.stringify({ event: "loan_requested", loanId: "loan_1" });
    const signature = await signPayload(payload, SECRET);

    await expect(verifySignature(payload, signature, SECRET)).resolves.toBe(true);
  });

  it("rejects a tampered payload", async () => {
    const payload = JSON.stringify({ event: "loan_requested", loanId: "loan_1" });
    const signature = await signPayload(payload, SECRET);
    const tampered = payload.replace("loan_1", "loan_2");

    await expect(verifySignature(tampered, signature, SECRET)).resolves.toBe(false);
  });

  it("rejects a signature made with a different secret", async () => {
    const payload = "payload";
    const signature = await signPayload(payload, "wrong-secret");

    await expect(verifySignature(payload, signature, SECRET)).resolves.toBe(false);
  });

  it("rejects missing or malformed signatures", async () => {
    await expect(verifySignature("payload", null, SECRET)).resolves.toBe(false);
    await expect(verifySignature("payload", "", SECRET)).resolves.toBe(false);
    await expect(verifySignature("payload", "not-a-signature", SECRET)).resolves.toBe(false);
  });

  it("accepts an uppercase signature with surrounding whitespace", async () => {
    const payload = "payload";
    const signature = await signPayload(payload, SECRET);

    await expect(
      verifySignature(payload, `  ${signature.toUpperCase()}  `, SECRET)
    ).resolves.toBe(true);
  });

  it("compares strings without leaking content", () => {
    expect(timingSafeEqual("same", "same")).toBe(true);
    expect(timingSafeEqual("same", "samf")).toBe(false);
    expect(timingSafeEqual("short", "much-longer-value")).toBe(false);
    expect(timingSafeEqual("", "")).toBe(true);
  });
});

describe("timestamp validation", () => {
  const now = new Date("2026-01-01T12:00:00.000Z").getTime();

  it("accepts timestamps inside the skew window in seconds and milliseconds", () => {
    const seconds = Math.floor(now / 1000);

    expect(verifyTimestamp(String(seconds), now)).toBe(true);
    expect(verifyTimestamp(String(now), now)).toBe(true);
  });

  it("rejects expired timestamps", () => {
    const expired = String(now - MAX_TIMESTAMP_SKEW_MS - 1000);

    expect(verifyTimestamp(expired, now)).toBe(false);
  });

  it("rejects invalid, empty, and missing timestamps", () => {
    expect(verifyTimestamp("", now)).toBe(false);
    expect(verifyTimestamp("not-a-timestamp", now)).toBe(false);
    expect(verifyTimestamp(null, now)).toBe(false);
    expect(verifyTimestamp(undefined, now)).toBe(false);
  });

  it("parses seconds and milliseconds", () => {
    expect(parseTimestamp(String(now))).toBe(now);
    expect(parseTimestamp(String(Math.floor(now / 1000)))).toBe(now);
  });

  it("rejects expired signed requests even with a valid signature", async () => {
    const timestamp = String(now - MAX_TIMESTAMP_SKEW_MS - 1000);
    const payload = `GET:/n8n/overdue-loans:${timestamp}`;
    const signature = await signPayload(payload, SECRET);

    await expect(
      verifySignedRequest(payload, signature, SECRET, timestamp, now)
    ).resolves.toBe(false);
  });

  it("accepts fresh signed requests", async () => {
    const timestamp = String(now);
    const payload = `GET:/n8n/overdue-loans:${timestamp}`;
    const signature = await signPayload(payload, SECRET);

    await expect(
      verifySignedRequest(payload, signature, SECRET, timestamp, now)
    ).resolves.toBe(true);
  });
});