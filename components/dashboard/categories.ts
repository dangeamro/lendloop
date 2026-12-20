export const CATEGORIES = [
  { value: "all", label: "All categories" },
  { value: "power_tools", label: "Power tools" },
  { value: "garden", label: "Garden" },
  { value: "kitchen", label: "Kitchen" },
  { value: "camping", label: "Camping" },
  { value: "automotive", label: "Automotive" },
  { value: "other", label: "Other" },
] as const;

export const LIST_CATEGORIES = CATEGORIES.filter((category) => category.value !== "all");

export const CATEGORY_LABELS: Record<string, string> = {
  power_tools: "Power tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  automotive: "Automotive",
  other: "Other",
};

export const CONDITIONS = [
  { value: "new", label: "New" },
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
] as const;

export type ToolCondition = (typeof CONDITIONS)[number]["value"];
export type ToolCategory = (typeof LIST_CATEGORIES)[number]["value"];