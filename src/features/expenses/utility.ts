import {
  UTILITY_META,
  UTILITY_TYPES,
  type Expense,
  type UtilityType,
} from "@/types";

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "");
}

/** 名前（品名や固定費名）から光熱費の内訳を推定する */
export function utilityTypeFromName(name: string): UtilityType | null {
  const normalized = normalizeName(name);
  if (!normalized) {
    return null;
  }
  for (const type of UTILITY_TYPES) {
    if (
      UTILITY_META[type].aliases.some(
        (alias) => normalizeName(alias) === normalized,
      )
    ) {
      return type;
    }
  }
  return null;
}

/** 支出の光熱費内訳。内訳未設定の古いデータは品名から推定する */
export function resolveUtilityType(expense: Expense): UtilityType | null {
  if (expense.utilityType) {
    return expense.utilityType;
  }
  if (expense.category !== "utility") {
    return null;
  }
  return utilityTypeFromName(expense.title);
}

/** 対象月の支出に、光熱費の各内訳が記入されているか */
export function recordedUtilityTypes(
  monthExpenses: Expense[],
): Set<UtilityType> {
  const recorded = new Set<UtilityType>();
  monthExpenses.forEach((expense) => {
    const type = resolveUtilityType(expense);
    if (type) {
      recorded.add(type);
    }
  });
  return recorded;
}
