"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect } from "react";
import { ToastProvider } from "./Toast";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

function UserSync() {
  const { isSignedIn } = useAuth();
  const syncUser = useMutation(api.users.syncUser);

  useEffect(() => {
    if (isSignedIn) {
      syncUser().catch(console.error);
    }
  }, [isSignedIn, syncUser]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <ToastProvider>
          <UserSync />
          {children}
        </ToastProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}