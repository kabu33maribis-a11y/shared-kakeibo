import { describe, expect, it } from "vitest";
import type { Expense } from "@/types";
import {
  recordedUtilityTypes,
  resolveUtilityType,
  utilityTypeFromName,
} from "./utility";

function createExpense(overrides: Partial<Expense> = {}): Expense {
  return {
    id: "expense-1",
    date: "2026-12-01",
    category: "utility",
    title: "",
    amount: 1000,
    paidBy: "member1",
    createdAt: {} as Expense["createdAt"],
    ...overrides,
  };
}

describe("utility", () => {
  it("infers utility type from names", () => {
    expect(utilityTypeFromName("電気")).toBe("electricity");
    expect(utilityTypeFromName(" Wi-Fi ")).toBe("wifi");
    expect(utilityTypeFromName("WiFi")).toBe("wifi");
    expect(utilityTypeFromName("水道代")).toBe("water");
    expect(utilityTypeFromName("スーパー")).toBeNull();
  });

  it("prefers explicit utilityType over the title", () => {
    expect(
      resolveUtilityType(createExpense({ utilityType: "gas", title: "電気" })),
    ).toBe("gas");
  });

  it("only infers from title for utility category", () => {
    expect(
      resolveUtilityType(createExpense({ category: "food", title: "ガス" })),
    ).toBeNull();
  });

  it("collects recorded utility types in a month", () => {
    const recorded = recordedUtilityTypes([
      createExpense({ utilityType: "electricity" }),
      createExpense({ id: "2", title: "wifi" }),
      createExpense({ id: "3", category: "food", title: "食材" }),
    ]);
    expect([...recorded].sort()).toEqual(["electricity", "wifi"]);
  });
});
