"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToast } from "../Toast";
import { ErrorNotice, errorMessage } from "./ui";
import type { Tool } from "./types";

export function ToolRequestModal({
  tool,
  onClose,
}: {
  tool: Tool;
  onClose: () => void;
}) {
  const requestBorrow = useMutation(api.loans.requestBorrow);
  const { showToast } = useToast();

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError("Choose both a start and end date.");
      return;
    }

    if (endDate < startDate) {
      setError("End date must be on or after start date.");
      return;
    }

    setSubmitting(true);
    try {
      await requestBorrow({ toolId: tool._id, startDate, endDate });
      showToast(`Borrow request sent for ${tool.name}.`);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-zinc-950/50 p-4"
      onClick={onClose}
    >
      <div className="flex min-h-full items-center justify-center">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-modal-title"
          className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="request-modal-title"
                className="text-lg font-semibold text-zinc-900"
              >
                Request {tool.name}
              </h2>
              <p className="mt-1 text-sm text-zinc-600">
                {tool.ownerName} · {tool.condition}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close request dialog"
              className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="request-start-date"
                className="block text-sm font-medium text-zinc-900"
              >
                Start date
              </label>
              <input
                id="request-start-date"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label
                htmlFor="request-end-date"
                className="block text-sm font-medium text-zinc-900"
              >
                End date
              </label>
              <input
                id="request-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                required
              />
            </div>

            {error && (
              <ErrorNotice
                title="Couldn't send request"
                message={error}
                onDismiss={() => setError(null)}
              />
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Sending..." : "Send request"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}