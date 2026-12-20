export const TOOL_CATEGORIES = [
  "power_tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "other",
] as const;

export const TOOL_CONDITIONS = ["new", "good", "fair"] as const;

const CATEGORY_SET: ReadonlySet<string> = new Set(TOOL_CATEGORIES);
const CONDITION_SET: ReadonlySet<string> = new Set(TOOL_CONDITIONS);

export function isToolCategory(
  value: string
): value is (typeof TOOL_CATEGORIES)[number] {
  return CATEGORY_SET.has(value);
}

export function isToolCondition(
  value: string
): value is (typeof TOOL_CONDITIONS)[number] {
  return CONDITION_SET.has(value);
}