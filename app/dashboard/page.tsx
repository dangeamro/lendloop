"use client";

import { useState } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { useQuery_experimental } from "convex/react";
import { api } from "@/convex/_generated/api";
import { AdminPanel } from "@/components/dashboard/AdminPanel";
import { BrowseTools } from "@/components/dashboard/BrowseTools";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardTabs, type Tab } from "@/components/dashboard/DashboardTabs";
import { IncomingRequests } from "@/components/dashboard/IncomingRequests";
import { MyListings } from "@/components/dashboard/MyListings";
import { MyRequests } from "@/components/dashboard/MyRequests";
import { ErrorNotice } from "@/components/dashboard/ui";

function Dashboard() {
  const me = useQuery_experimental({
    query: api.users.me,
    args: {},
  });
  const [tab, setTab] = useState<Tab>("browse");

  if (me.status === "pending") {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm text-zinc-500">Loading your dashboard...</p>
      </main>
    );
  }

  if (me.status === "error") {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <ErrorNotice
          title="Couldn't load your account"
          message={me.error.message}
        />
      </main>
    );
  }

  if (me.data === null) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <ErrorNotice
          title="Profile not ready"
          message="Your account is being set up. Refresh the page in a moment to continue."
        />
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader name={me.data.name} role={me.data.role} />
      <DashboardTabs
        value={tab}
        onChange={setTab}
        showAdmin={me.data.role === "admin"}
      />
      <main className="mx-auto max-w-6xl px-6 py-8">
        {tab === "browse" && <BrowseTools currentUserId={me.data._id} />}
        {tab === "listings" && <MyListings />}
        {tab === "requests" && <MyRequests />}
        {tab === "incoming" && <IncomingRequests />}
        {tab === "admin" && me.data.role === "admin" && <AdminPanel />}
      </main>
    </div>
  );
}

function SignInPrompt() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
        LendLoop Dashboard
      </h1>
      <p className="mt-3 text-zinc-600">
        Sign in to view your tools, borrow requests, and incoming lending
        requests.
      </p>
      <SignInButton mode="modal">
        <button className="mt-6 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-800">
          Sign in
        </button>
      </SignInButton>
    </main>
  );
}

export default function DashboardPage() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-sm text-zinc-500">Loading...</p>
      </main>
    );
  }

  if (!isSignedIn) {
    return <SignInPrompt />;
  }

  return <Dashboard />;
}