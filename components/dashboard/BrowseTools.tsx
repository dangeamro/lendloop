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

function matchesQuery(tool: Tool, query: string): boolean {
  if (!query) return true;

  const normalized = query.toLowerCase();

  return (
    tool.name.toLowerCase().includes(normalized) ||
    tool.description.toLowerCase().includes(normalized)
  );
}

export function BrowseTools({ currentUserId }: { currentUserId: Id<"users"> }) {
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);

  const tools = useQuery_experimental({
    query: api.tools.listAll,
    args: { category },
  });

  const normalizedQuery = query.trim();

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-zinc-900">Browse tools</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Request available tools from trusted neighbors.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <label htmlFor="tool-search" className="sr-only">
              Search tools by name or description
            </label>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400"
            >
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 4 4" strokeLinecap="round" />
            </svg>
            <input
              id="tool-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tools..."
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pr-9 pl-9 text-sm placeholder:text-zinc-500 focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-zinc-500 transition-colors hover:text-zinc-900"
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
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
      </div>

      <QueryView
        state={tools}
        loading="Loading tools..."
        errorTitle="Couldn't load tools"
      >
        {(items) => {
          const visibleTools = items.filter((tool) =>
            matchesQuery(tool, normalizedQuery)
          );

          if (visibleTools.length === 0) {
            return (
              <EmptyState
                title={
                  normalizedQuery
                    ? "No tools match your search"
                    : "No tools in this category"
                }
                message={
                  normalizedQuery
                    ? "Try a different name or description, or clear the search."
                    : "Check back later or list a tool you own."
                }
              />
            );
          }

          return (
            <>
              <p aria-live="polite" className="text-sm text-zinc-600">
                {visibleTools.length}{" "}
                {visibleTools.length === 1 ? "tool" : "tools"}
                {normalizedQuery ? ` matching "${normalizedQuery}"` : ""}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {visibleTools.map((tool) => {
                  const isOwner = tool.ownerId === currentUserId;
                  const canRequest = tool.status === "available" && !isOwner;

                  return (
                    <article
                      key={tool._id}
                      className="flex min-w-0 flex-col rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="break-words font-semibold text-zinc-900">
                          {tool.name}
                        </h3>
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

                      <p className="mt-3 line-clamp-3 break-words text-sm text-zinc-600">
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
                          <p className="text-sm text-zinc-500">
                            This is your listing.
                          </p>
                        ) : (
                          <p className="text-sm text-zinc-500">
                            Currently borrowed.
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          );
        }}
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