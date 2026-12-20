"use client";

import { useState } from "react";
import { useMutation, useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToast } from "../Toast";
import { ActivityTimeline } from "./ActivityTimeline";
import { QueryView } from "./QueryView";
import type { LoanWithParties } from "./types";
import {
  EmptyState,
  ErrorNotice,
  StatusBadge,
  errorMessage,
  formatDate,
} from "./ui";

export function IncomingRequests() {
  const loans = useQuery_experimental({
    query: api.loans.listIncomingRequests,
    args: {},
  });
  const updateStatus = useMutation(api.loans.updateStatus);
  const { showToast } = useToast();

  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleStatus(
    loanId: LoanWithParties["_id"],
    status: "approved" | "declined" | "returned"
  ) {
    setUpdatingId(loanId);
    setError(null);

    try {
      await updateStatus({ loanId, status });
      showToast(
        status === "approved"
          ? "Request approved."
          : status === "declined"
            ? "Request declined."
            : "Loan marked as returned."
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">
          Incoming requests
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          Requests for tools you own. Approve, decline, or mark items returned.
        </p>
      </div>

      {error && (
        <ErrorNotice
          title="Couldn't update request"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <QueryView
        state={loans}
        loading="Loading incoming requests..."
        errorTitle="Couldn't load incoming requests"
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              title="No incoming requests"
              message="When someone requests one of your tools, it will show up here."
            />
          ) : (
            <div className="grid gap-4">
              {items.map((loan) => (
                <IncomingCard
                  key={loan._id}
                  loan={loan}
                  busy={updatingId === loan._id}
                  onStatus={handleStatus}
                />
              ))}
            </div>
          )
        }
      </QueryView>
    </section>
  );
}

function IncomingCard({
  loan,
  busy,
  onStatus,
}: {
  loan: LoanWithParties;
  busy: boolean;
  onStatus: (
    loanId: LoanWithParties["_id"],
    status: "approved" | "declined" | "returned"
  ) => void;
}) {
  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-zinc-900">{loan.toolName}</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Borrower: {loan.borrowerName ?? "Neighbor"}
          </p>
          <p className="text-sm text-zinc-600">
            {formatDate(loan.startDate)} → {formatDate(loan.endDate)}
          </p>
        </div>
        <StatusBadge status={loan.status} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {loan.status === "pending" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(loan._id, "approved")}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? "Updating..." : "Approve"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onStatus(loan._id, "declined")}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Decline
            </button>
          </>
        )}

        {loan.status === "approved" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onStatus(loan._id, "returned")}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Updating..." : "Mark Returned"}
          </button>
        )}

        {(loan.status === "declined" || loan.status === "returned") && (
          <span className="text-sm text-zinc-500">This request is closed.</span>
        )}
      </div>

      <ActivityTimeline logs={loan.recentActivity} />
    </article>
  );
}