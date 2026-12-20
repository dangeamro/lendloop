"use client";

import { useState } from "react";
import { useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { CATEGORIES, CATEGORY_LABELS } from "./categories";
import { QueryView } from "./QueryView";
import { ToolRequestModal } from "./ToolRequestModal";
import type { Tool } from "./types";
import { cx, EmptyState, StatusBadge } from "./ui";

export function BrowseTools({ currentUserId }: { currentUserId: Id<"users"> }) {
  const [category, setCategory] = useState<string>("all");
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);

  const tools = useQuery_experimental({
    query: api.tools.listAll,
    args: { category },
  });

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Browse tools</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Request available tools from trusted neighbors.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCategory(option.value)}
              aria-pressed={category === option.value}
              className={cx(
                "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                category === option.value
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <QueryView
        state={tools}
        loading="Loading tools..."
        errorTitle="Couldn't load tools"
      >
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              title="No tools in this category"
              message="Check back later or list a tool you own."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((tool) => {
                const isOwner = tool.ownerId === currentUserId;
                const canRequest = tool.status === "available" && !isOwner;

                return (
                  <article
                    key={tool._id}
                    className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-zinc-900">{tool.name}</h3>
                      <StatusBadge status={tool.status} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-full bg-zinc-100 px-2 py-1 font-medium text-zinc-700">
                        {CATEGORY_LABELS[tool.category] ?? tool.category}
                      </span>
                      <span className="rounded-full bg-zinc-100 px-2 py-1 capitalize text-zinc-700">
                        {tool.condition}
                      </span>
                      {tool.ownerIsTrusted && (
                        <span className="rounded-full bg-indigo-50 px-2 py-1 font-medium text-indigo-700">
                          Trusted Lender
                        </span>
                      )}
                    </div>

                    <p className="mt-3 line-clamp-3 text-sm text-zinc-600">
                      {tool.description}
                    </p>

                    <p className="mt-4 text-sm text-zinc-700">
                      Owner: <span className="font-medium">{tool.ownerName}</span>
                    </p>

                    <div className="mt-auto pt-5">
                      {canRequest ? (
                        <button
                          type="button"
                          onClick={() => setSelectedTool(tool)}
                          className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800"
                        >
                          Request to borrow
                        </button>
                      ) : isOwner ? (
                        <p className="text-sm text-zinc-500">This is your listing.</p>
                      ) : (
                        <p className="text-sm text-zinc-500">Currently borrowed.</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        }
      </QueryView>

      {selectedTool && (
        <ToolRequestModal
          tool={selectedTool}
          onClose={() => setSelectedTool(null)}
        />
      )}
    </section>
  );
}