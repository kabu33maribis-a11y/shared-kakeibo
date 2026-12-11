"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { Expense, MemberKey } from "@/types";
import { CATEGORY_META } from "@/types";

interface RecentExpensesProps {
  expenses: Expense[];
  memberLabels: Record<MemberKey, string>;
  limit?: number;
}

/** 保存直後は serverTimestamp が未確定 (null) なので最新扱いにする */
function addedAtMillis(expense: Expense): number {
  return expense.createdAt?.toMillis?.() ?? Number.POSITIVE_INFINITY;
}

export function selectRecentExpenses(expenses: Expense[], limit: number) {
  return [...expenses]
    .sort((a, b) => addedAtMillis(b) - addedAtMillis(a))
    .slice(0, limit);
}

export function RecentExpenses({
  expenses,
  memberLabels,
  limit = 5,
}: RecentExpensesProps) {
  const recent = selectRecentExpenses(expenses, limit);

  if (recent.length === 0) {
    return null;
  }

  return (
    <Card size="sm" className="gap-1.5 py-2">
      <CardHeader className="px-4">
        <h2 className="text-sm font-semibold">最近の追加</h2>
      </CardHeader>
      <CardContent className="px-3">
        <ul className="divide-y divide-border/60">
          {recent.map((expense) => (
            <li
              key={expense.id}
              className="flex items-center gap-2.5 px-1 py-1.5"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-base">
                {CATEGORY_META[expense.category]?.emoji ?? "🧺"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {expense.title || "（品名なし）"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {expense.date} · {memberLabels[expense.paidBy]}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold tabular-nums">
                {expense.amount.toLocaleString("ja-JP")}円
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
