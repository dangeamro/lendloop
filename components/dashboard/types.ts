import type { Doc } from "@/convex/_generated/dataModel";

export type Tool = Doc<"tools"> & {
  ownerName: string;
  ownerIsTrusted: boolean;
};

export type Listing = Doc<"tools">;

export type User = Doc<"users">;

export type AutomationLog = Doc<"automationLogs">;

export type LoanWithParties = Doc<"loans"> & {
  toolName: string;
  lenderName?: string;
  borrowerName?: string;
  recentActivity: AutomationLog[];
};

export type AdminLoan = Doc<"loans"> & {
  toolName: string;
  lenderName: string;
  borrowerName: string;
};