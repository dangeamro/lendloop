"use client";

import { useState } from "react";
import { useMutation, useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useToast } from "../Toast";
import { QueryView } from "./QueryView";
import type { AdminLoan, Listing, User } from "./types";
import {
  ConfirmDialog,
  EmptyState,
  ErrorNotice,
  StatusBadge,
  cx,
  errorMessage,
  formatDate,
} from "./ui";

export function AdminPanel() {
  const loans = useQuery_experimental({
    query: api.loans.listAllAdmin,
    args: {},
  });
  const tools = useQuery_experimental({
    query: api.tools.listAll,
    args: { category: "all" },
  });
  const users = useQuery_experimental({
    query: api.users.listAllUsers,
    args: {},
  });

  const removeTool = useMutation(api.tools.remove);
  const setTrustedLender = useMutation(api.users.setTrustedLender);
  const { showToast } = useToast();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingRemove, setPendingRemove] = useState<Listing | null>(null);

  async function confirmRemove() {
    if (!pendingRemove) return;

    const tool = pendingRemove;
    setBusyId(tool._id);
    setError(null);

    try {
      await removeTool({ toolId: tool._id });
      setPendingRemove(null);
      showToast("Listing removed.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleTrusted(user: User) {
    setBusyId(user._id);
    setError(null);
    try {
      await setTrustedLender({
        userId: user._id,
        isTrustedLender: !user.isTrustedLender,
      });
      showToast("Lender trust updated.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900">Admin</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Platform loans, tool listings, and lender trust.
        </p>
      </div>

      {error && (
        <ErrorNotice
          title="Admin action failed"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">All loans</h3>

        <QueryView
          state={loans}
          loading="Loading loans..."
          errorTitle="Couldn't load loans"
        >
          {(items) =>
            items.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No loans yet"
                  message="Loans across the platform will appear here."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                      <th className="py-2 pr-4">Tool</th>
                      <th className="py-2 pr-4">Lender</th>
                      <th className="py-2 pr-4">Borrower</th>
                      <th className="py-2 pr-4">Dates</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {items.map((loan) => (
                      <LoanRow key={loan._id} loan={loan} />
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </QueryView>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">Tool listings</h3>

        <QueryView
          state={tools}
          loading="Loading tool listings..."
          errorTitle="Couldn't load tool listings"
        >
          {(items) =>
            items.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No tool listings"
                  message="Tools across the platform will appear here."
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-200">
                {items.map((tool) => (
                  <li
                    key={tool._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">{tool.name}</p>
                      <p className="text-sm text-zinc-600">
                        {tool.ownerName} · {tool.category} · {tool.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingRemove(tool)}
                      disabled={busyId === tool._id}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {busyId === tool._id ? "Removing..." : "Remove listing"}
                    </button>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryView>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-zinc-900">
          Users and lender trust
        </h3>

        <QueryView
          state={users}
          loading="Loading users..."
          errorTitle="Couldn't load users"
        >
          {(items) =>
            items.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No users yet"
                  message="Users will appear here after they sign in."
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-200">
                {items.map((user) => (
                  <li
                    key={user._id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="font-medium text-zinc-900">{user.name}</p>
                      <p className="text-sm text-zinc-600">
                        {user.email} · {user.role}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={cx(
                          "rounded-full px-2.5 py-1 text-xs font-medium",
                          user.isTrustedLender
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-zinc-100 text-zinc-600"
                        )}
                      >
                        {user.isTrustedLender ? "Trusted" : "Not trusted"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleTrusted(user)}
                        disabled={busyId === user._id}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {busyId === user._id
                          ? "Saving..."
                          : user.isTrustedLender
                            ? "Remove trust"
                            : "Trust lender"}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryView>
      </div>

      <ConfirmDialog
        open={pendingRemove !== null}
        title="Remove listing?"
        message={
          pendingRemove
            ? `Remove "${pendingRemove.name}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Remove listing"
        busy={pendingRemove !== null && busyId === pendingRemove._id}
        onConfirm={confirmRemove}
        onCancel={() => setPendingRemove(null)}
      />
    </section>
  );
}

function LoanRow({ loan }: { loan: AdminLoan }) {
  return (
    <tr>
      <td className="py-3 pr-4 font-medium text-zinc-900">{loan.toolName}</td>
      <td className="py-3 pr-4 text-zinc-700">{loan.lenderName}</td>
      <td className="py-3 pr-4 text-zinc-700">{loan.borrowerName}</td>
      <td className="py-3 pr-4 text-zinc-600">
        {formatDate(loan.startDate)} → {formatDate(loan.endDate)}
      </td>
      <td className="py-3">
        <StatusBadge status={loan.status} />
      </td>
    </tr>
  );
}