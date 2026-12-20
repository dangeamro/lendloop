"use client";

import { useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import { ActivityTimeline } from "./ActivityTimeline";
import { QueryView } from "./QueryView";
import type { LoanWithParties } from "./types";
import { EmptyState, StatusBadge, formatDate } from "./ui";

export function MyRequests() {
  const requests = useQuery_experimental({
    query: api.loans.listMyRequests,
    args: {},
  });

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">My requests</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Tools you have asked to borrow and their latest automation activity.
        </p>
      </div>

      <QueryView
        state={requests}
        loading="Loading your requests..."
        errorTitle="Couldn't load your requests"
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              title="No borrow requests yet"
              message="Browse available tools and send your first request."
            />
          ) : (
            <div className="grid gap-4">
              {items.map((loan) => (
                <RequestCard key={loan._id} loan={loan} />
              ))}
            </div>
          )
        }
      </QueryView>
    </section>
  );
}

function RequestCard({ loan }: { loan: LoanWithParties }) {
  return (
    <article className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-zinc-900">{loan.toolName}</h3>
          <p className="mt-1 text-sm text-zinc-600">
            Lender: {loan.lenderName ?? "Neighbor"}
          </p>
          <p className="text-sm text-zinc-600">
            {formatDate(loan.startDate)} → {formatDate(loan.endDate)}
          </p>
        </div>
        <StatusBadge status={loan.status} />
      </div>

      <ActivityTimeline logs={loan.recentActivity} />
    </article>
  );
}