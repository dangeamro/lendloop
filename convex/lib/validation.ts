import { isToolCategory } from "./categories";

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function requiredText(
  value: string,
  maxLength: number,
  label: string
): ValidationResult<string> {
  const trimmed = value.trim();

  if (!trimmed) {
    return { ok: false, error: `${label} is required.` };
  }

  if (trimmed.length > maxLength) {
    return {
      ok: false,
      error: `${label} must be ${maxLength} characters or fewer.`,
    };
  }

  return { ok: true, value: trimmed };
}

export function isIsoDate(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateLoanDateRange(
  startDate: string,
  endDate: string
): ValidationResult<{ startDate: string; endDate: string }> {
  if (!isIsoDate(startDate)) {
    return {
      ok: false,
      error: "Start date must be a valid date in YYYY-MM-DD format.",
    };
  }

  if (!isIsoDate(endDate)) {
    return {
      ok: false,
      error: "End date must be a valid date in YYYY-MM-DD format.",
    };
  }

  if (endDate < startDate) {
    return { ok: false, error: "End date must be on or after start date." };
  }

  return { ok: true, value: { startDate, endDate } };
}

export type DateRangeLoan = {
  startDate: string;
  endDate: string;
  status: string;
};

export function hasDateConflict(
  startDate: string,
  endDate: string,
  loans: DateRangeLoan[]
): boolean {
  return loans.some(
    (loan) =>
      (loan.status === "pending" || loan.status === "approved") &&
      startDate <= loan.endDate &&
      endDate >= loan.startDate
  );
}

export function normalizeToolInput(args: {
  name: string;
  category: string;
  description: string;
}): ValidationResult<{ name: string; category: string; description: string }> {
  const name = requiredText(args.name, 120, "Tool name");

  if (!name.ok) return name;

  const description = requiredText(args.description, 2000, "Tool description");

  if (!description.ok) return description;

  if (!isToolCategory(args.category)) {
    return { ok: false, error: "Choose a valid tool category." };
  }

  return {
    ok: true,
    value: {
      name: name.value,
      category: args.category,
      description: description.value,
    },
  };
}