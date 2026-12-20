"use client";

import { cx } from "./ui";

export type Tab = "browse" | "listings" | "requests" | "incoming" | "admin";

const TABS: Array<{ id: Tab; label: string; adminOnly?: boolean }> = [
  { id: "browse", label: "Browse Tools" },
  { id: "listings", label: "My Listings" },
  { id: "requests", label: "My Requests" },
  { id: "incoming", label: "Incoming Requests" },
  { id: "admin", label: "Admin", adminOnly: true },
];

export function DashboardTabs({
  value,
  onChange,
  showAdmin,
}: {
  value: Tab;
  onChange: (tab: Tab) => void;
  showAdmin: boolean;
}) {
  return (
    <nav
      aria-label="Dashboard sections"
      className="overflow-x-auto border-b border-zinc-200 bg-white"
    >
      <div className="mx-auto flex max-w-6xl snap-x gap-1 px-4 sm:px-6">
        {TABS.filter((tab) => !tab.adminOnly || showAdmin).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={value === tab.id ? "page" : undefined}
            className={cx(
              "whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors snap-start sm:px-4",
              value === tab.id
                ? "border-zinc-900 text-zinc-900"
                : "border-transparent text-zinc-600 hover:text-zinc-900"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </nav>
  );
}