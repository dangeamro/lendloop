"use client";

import type { ReactNode } from "react";
import type { UseQueryResult } from "convex/react";
import { ErrorNotice } from "./ui";

export function QueryView<T>({
  state,
  children,
  loading = "Loading...",
  errorTitle = "Couldn't load data",
}: {
  state: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  loading?: string;
  errorTitle?: string;
}) {
  if (state.status === "pending") {
    return <p className="text-sm text-zinc-500">{loading}</p>;
  }

  if (state.status === "error") {
    return <ErrorNotice title={errorTitle} message={state.error.message} />;
  }

  return <>{children(state.data)}</>;
}