'use client';

import { BUDGET_OPTIONS } from '@/lib/recommendations';
import type { BudgetChoice } from '@/lib/recommendations';

interface BudgetSelectorProps {
  value: BudgetChoice;
  onChange: (choice: BudgetChoice) => void;
}

// A radio group: arrow keys move between options, Tab leaves the group.
// The radio input is visually hidden but focusable; the label shows the focus ring.
export default function BudgetSelector({ value, onChange }: BudgetSelectorProps) {
  return (
    <fieldset data-testid="budget-selector">
      <legend className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide mb-2">
        Budget
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {BUDGET_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              data-testid={`budget-option-${option.value}`}
              className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border px-3 py-2 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-zinc-900 dark:has-[:focus-visible]:outline-zinc-100 ${
                selected
                  ? 'border-brand bg-brand text-brand-foreground'
                  : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <input
                type="radio"
                name="budget"
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span className="font-medium">{option.label}</span>
              <span className="text-xs opacity-80">{option.band}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
