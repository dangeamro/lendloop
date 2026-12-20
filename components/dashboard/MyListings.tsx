"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CATEGORIES, CATEGORY_LABELS, CONDITIONS, type ToolCategory, type ToolCondition } from "./categories";
import { QueryView } from "./QueryView";
import { ListSkeleton } from "./Skeletons";
import { useToast } from "../Toast";
import type { Listing } from "./types";
import {
  ConfirmDialog,
  ConditionBadge,
  EmptyState,
  ErrorNotice,
  StatusBadge,
  errorMessage,
} from "./ui";

const EMPTY_FORM = {
  name: "",
  category: "power_tools" as ToolCategory,
  condition: "good" as ToolCondition,
  description: "",
};

export function MyListings() {
  const tools = useQuery_experimental({
    query: api.tools.listMine,
    args: {},
  });
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<Listing["_id"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);

  function updateField<Key extends keyof typeof form>(
    key: Key,
    value: (typeof form)[Key]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startEdit(tool: Listing) {
    setEditingId(tool._id);
    setForm({
      name: tool.name,
      category: tool.category as ToolCategory,
      condition: tool.condition,
      description: tool.description,
    });
    setError(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim() || !form.description.trim()) {
      setError("Name and description are required.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingId) {
        await updateTool({ toolId: editingId, ...form });
        cancelEdit();
        showToast("Listing updated.");
      } else {
        await createTool(form);
        setForm(EMPTY_FORM);
        showToast("Tool listed.");
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;

    const tool = pendingDelete;
    setPendingDelete(null);
    setError(null);

    try {
      await removeTool({ toolId: tool._id });
      if (editingId === tool._id) cancelEdit();
      showToast("Listing removed.");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">
          {editingId ? "Edit tool" : "List a new tool"}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="tool-name"
              className="block text-sm font-medium text-zinc-900"
            >
              Name
            </label>
            <input
              id="tool-name"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder="Cordless drill"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tool-category"
                className="block text-sm font-medium text-zinc-900"
              >
                Category
              </label>
              <select
                id="tool-category"
                value={form.category}
                onChange={(event) =>
                  updateField("category", event.target.value as ToolCategory)
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((category) => category.value !== "all").map(
                  (category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="tool-condition"
                className="block text-sm font-medium text-zinc-900"
              >
                Condition
              </label>
              <select
                id="tool-condition"
                value={form.condition}
                onChange={(event) =>
                  updateField("condition", event.target.value as ToolCondition)
                }
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
              >
                {CONDITIONS.map((condition) => (
                  <option key={condition.value} value={condition.value}>
                    {condition.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="tool-description"
              className="block text-sm font-medium text-zinc-900"
            >
              Description
            </label>
            <textarea
              id="tool-description"
              value={form.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              placeholder="Describe the condition, included parts, and pickup details."
              rows={4}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              required
            />
          </div>

          {error && (
            <ErrorNotice
              title="Couldn't save tool"
              message={error}
              onDismiss={() => setError(null)}
            />
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Create tool"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-zinc-900">Your listings</h2>

        <QueryView
          state={tools}
          loading="Loading your listings..."
          errorTitle="Couldn't load your listings"
          skeleton={<ListSkeleton />}
        >
          {(items) =>
            items.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No listings yet"
                  message="Add your first tool using the form."
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-zinc-200">
                {items.map((tool) => (
                  <li key={tool._id} className="py-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-zinc-900">{tool.name}</p>
                        <p className="mt-1 text-sm text-zinc-600">
                          {CATEGORY_LABELS[tool.category] ?? tool.category} ·{" "}
                          <ConditionBadge condition={tool.condition} />
                        </p>
                      </div>
                      <StatusBadge status={tool.status} />
                    </div>

                    <p className="mt-2 text-sm text-zinc-600">{tool.description}</p>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(tool)}
                        className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(tool)}
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50"
                      >
                        Delete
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
        open={pendingDelete !== null}
        title="Remove listing?"
        message={
          pendingDelete
            ? `Remove "${pendingDelete.name}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Remove listing"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  );
}