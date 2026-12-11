"use client";

import { useEffect, useState } from "react";
import { Check, Minus } from "lucide-react";
import { useAuth } from "@/features/auth/auth_context";
import {
  recordedUtilityTypes,
  utilityTypeFromName,
} from "@/features/expenses/utility";
import {
  subscribeFixedCosts,
  unskipFixedCost,
} from "@/features/fixed_costs/fixed_cost_service";
import { cn } from "@/lib/utils";
import {
  UTILITY_META,
  UTILITY_TYPES,
  type Expense,
  type FixedCost,
} from "@/types";

interface FixedCostStatusProps {
  monthExpenses: Expense[];
  yearMonth: string;
}

type Status = "done" | "skipped" | "missing";

interface StatusItem {
  key: string;
  label: string;
  status: Status;
  /** スキップ取り消し対象の固定費 */
  skippedCost?: FixedCost;
}

/**
 * 選択した月の光熱費（電気・ガス・水道・WiFi）と固定費が
 * 記入済み / スキップ / 未記入 のどれかを一覧表示する
 */
export function FixedCostStatus({
  monthExpenses,
  yearMonth,
}: FixedCostStatusProps) {
  const { group } = useAuth();
  const [costs, setCosts] = useState<FixedCost[]>([]);

  useEffect(() => {
    if (!group) {
      return;
    }
    return subscribeFixedCosts(group.id, setCosts);
  }, [group]);

  if (!group) {
    return null;
  }

  const recordedTitles = new Set(monthExpenses.map((expense) => expense.title));
  const recordedUtilities = recordedUtilityTypes(monthExpenses);

  // 光熱費は毎月すべて記入される前提なので常に表示する。
  // 同名の固定費があれば、そのスキップ状態を使う
  const utilityItems: StatusItem[] = UTILITY_TYPES.map((type) => {
    const skippedCost = costs.find(
      (cost) =>
        utilityTypeFromName(cost.name) === type &&
        cost.skippedMonths.includes(yearMonth),
    );
    const done = recordedUtilities.has(type);
    return {
      key: `utility-${type}`,
      label: `${UTILITY_META[type].emoji}${UTILITY_META[type].label}`,
      status: done ? "done" : skippedCost ? "skipped" : "missing",
      skippedCost: done ? undefined : skippedCost,
    };
  });

  const fixedCostItems: StatusItem[] = costs
    .filter((cost) => utilityTypeFromName(cost.name) === null)
    .map((cost) => {
      const done = recordedTitles.has(cost.name);
      const skipped = !done && cost.skippedMonths.includes(yearMonth);
      return {
        key: cost.id,
        label: cost.name,
        status: done ? "done" : skipped ? "skipped" : "missing",
        skippedCost: skipped ? cost : undefined,
      };
    });

  const items = [...utilityItems, ...fixedCostItems];
  const missingCount = items.filter((item) => item.status === "missing").length;

  return (
    <div className="space-y-1" aria-label="光熱費・固定費の記入状況">
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const className = cn(
            "flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs font-medium",
            item.status === "done" &&
              "border-primary/30 bg-primary/10 text-primary",
            item.status === "skipped" &&
              "border-border bg-muted text-muted-foreground",
            item.status === "missing" &&
              "border-amber-400/60 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200",
          );

          if (item.status === "skipped" && item.skippedCost) {
            const cost = item.skippedCost;
            return (
              <button
                key={item.key}
                type="button"
                className={className}
                title="タップでスキップを取り消す"
                onClick={() => {
                  void unskipFixedCost(group.id, cost.id, yearMonth);
                }}
              >
                <Minus className="size-3" />
                {item.label}
                <span className="font-normal">スキップ</span>
              </button>
            );
          }

          return (
            <span key={item.key} className={className}>
              {item.status === "done" && <Check className="size-3" />}
              {item.label}
              {item.status === "missing" && (
                <span className="font-normal">未記入</span>
              )}
            </span>
          );
        })}
      </div>
      {missingCount > 0 && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          この月の未記入が{missingCount}件あります
        </p>
      )}
    </div>
  );
}
