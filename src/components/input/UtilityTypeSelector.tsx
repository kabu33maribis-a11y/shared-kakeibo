"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { UTILITY_META, UTILITY_TYPES, type UtilityType } from "@/types";

interface UtilityTypeSelectorProps {
  value: UtilityType | null;
  onChange: (value: UtilityType) => void;
  /** その月にすでに記入済みの内訳（チェックを表示） */
  recorded?: Set<UtilityType>;
}

export function UtilityTypeSelector({
  value,
  onChange,
  recorded,
}: UtilityTypeSelectorProps) {
  return (
    <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="光熱費の内訳">
      {UTILITY_TYPES.map((type) => {
        const meta = UTILITY_META[type];
        const selected = value === type;
        const done = recorded?.has(type) ?? false;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            className={cn(
              "relative flex h-8 min-w-0 items-center justify-center gap-1 rounded-lg border border-transparent bg-background/70 px-1 text-xs font-medium text-muted-foreground transition-all",
              selected &&
                "border-primary/30 bg-primary/10 text-primary shadow-sm",
            )}
            onClick={() => onChange(type)}
            title={done ? `${meta.label}（今月記入済み）` : meta.label}
          >
            <span className="leading-none">{meta.emoji}</span>
            <span className="truncate">{meta.label}</span>
            {done && (
              <Check
                className="absolute right-0.5 top-0.5 size-2.5 text-primary"
                aria-label="記入済み"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
