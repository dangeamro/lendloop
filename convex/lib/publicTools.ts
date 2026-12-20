import type { Doc } from "../_generated/dataModel";

export type PublicTool = Pick<Doc<"tools">, "_id" | "name" | "category">;

export function toPublicTool(tool: Doc<"tools">): PublicTool {
  return {
    _id: tool._id,
    name: tool.name,
    category: tool.category,
  };
}

export function getAvailablePublicTools(
  tools: Doc<"tools">[]
): PublicTool[] {
  return tools
    .filter((tool) => tool.status === "available")
    .map(toPublicTool);
}