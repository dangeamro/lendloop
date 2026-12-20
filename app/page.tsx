"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { CardsSkeleton } from "@/components/dashboard/Skeletons";

export default function HomePage() {
  const { isSignedIn } = useAuth();
  const publicTools = useQuery(api.tools.listPublic);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <header className="flex flex-col gap-3 border-b border-zinc-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">LendLoop</h1>
          <p className="mt-1 text-zinc-600">
            Borrow what you need. Lend what you do not.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isSignedIn ? (
            <>
              <Link
                href="/dashboard"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
              >
                Open Dashboard
              </Link>
              <UserButton />
            </>
          ) : (
            <SignInButton mode="modal">
              <button className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800">
                Sign in to lend or borrow
              </button>
            </SignInButton>
          )}
        </div>
      </header>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Available Neighborhood Tools</h2>
          <span className="text-xs text-zinc-500">
            Read-only preview · Sign in for details
          </span>
        </div>

        {publicTools === undefined ? (
          <div className="mt-6">
            <CardsSkeleton />
          </div>
        ) : publicTools.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
            No tools listed yet. Sign in to list the first tool in your neighborhood!
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {publicTools.map((tool) => (
              <div
                key={tool._id}
                className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
              >
                <span className="font-medium text-zinc-900">{tool.name}</span>
                <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium capitalize text-zinc-700">
                  {tool.category.replace("_", " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}