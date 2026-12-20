import { describe, expect, it } from "vitest";
import type { Doc, Id } from "../convex/_generated/dataModel";
import {
  getAvailablePublicTools,
  toPublicTool,
} from "../convex/lib/publicTools";

function makeTool(overrides: Partial<Doc<"tools">>): Doc<"tools"> {
  return {
    _id: "tool_1" as Id<"tools">,
    _creationTime: 0,
    ownerId: "user_1" as Id<"users">,
    name: "Cordless drill",
    category: "power_tools",
    condition: "good",
    description: "Includes battery and charger.",
    status: "available",
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

describe("public tool projection", () => {
  it("returns only id, name, and category", () => {
    const publicTool = toPublicTool(makeTool({}));

    expect(publicTool).toEqual({
      _id: "tool_1",
      name: "Cordless drill",
      category: "power_tools",
    });
    expect(Object.keys(publicTool).sort()).toEqual([
      "_id",
      "category",
      "name",
    ]);
  });

  it("never exposes owner or contact fields", () => {
    const publicTool = toPublicTool(makeTool({}));

    const forbiddenFields = [
      "ownerId",
      "ownerName",
      "email",
      "clerkId",
      "isTrustedLender",
      "status",
      "condition",
      "description",
      "createdAt",
      "updatedAt",
    ];

    for (const field of forbiddenFields) {
      expect(publicTool).not.toHaveProperty(field);
    }
  });

  it("filters to available tools", () => {
    const tools = [
      makeTool({ _id: "tool_1" as Id<"tools">, status: "available" }),
      makeTool({ _id: "tool_2" as Id<"tools">, status: "borrowed" }),
    ];

    expect(getAvailablePublicTools(tools).map((tool) => tool._id)).toEqual([
      "tool_1",
    ]);
  });
});