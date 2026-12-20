"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { cx } from "./ui";

export function DashboardHeader({
  name,
  role,
}: {
  name: string;
  role: "user" | "admin";
}) {
  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="whitespace-nowrap text-lg font-semibold tracking-tight text-zinc-900"
          >
            LendLoop
          </Link>
          <span
            className={cx(
              "rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
              role === "admin"
                ? "bg-indigo-50 text-indigo-700 ring-indigo-600/20"
                : "bg-zinc-100 text-zinc-700 ring-zinc-500/20"
            )}
          >
            {role === "admin" ? "Admin" : "Member"}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden max-w-[12rem] truncate text-sm text-zinc-600 sm:block">
            {name}
          </span>
          <UserButton />
        </div>
      </div>
    </header>
  );
}