"use client";

import type { ReactNode } from "react";
import type { UseQueryResult } from "convex/react";
import { CardsSkeleton } from "./Skeletons";
import { ErrorNotice } from "./ui";

export function QueryView<T>({
  state,
  children,
  loading = "Loading...",
  errorTitle = "Couldn't load data",
  skeleton,
}: {
  state: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  loading?: string;
  errorTitle?: string;
  skeleton?: ReactNode;
}) {
  if (state.status === "pending") {
    return (
      <div aria-busy="true" aria-live="polite" aria-label={loading}>
        {skeleton ?? <CardsSkeleton />}
      </div>
    );
  }

  if (state.status === "error") {
    return <ErrorNotice title={errorTitle} message={state.error.message} />;
  }

  return <>{children(state.data)}</>;
}