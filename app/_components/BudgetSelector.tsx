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
    <fieldset data-testid="budget-selector" className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-foreground">Budget</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {BUDGET_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              data-testid={`budget-option-${option.value}`}
              className={`relative flex min-h-11 cursor-pointer flex-col justify-center rounded-xl border px-4 py-2.5 text-sm shadow-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand ${
                selected
                  ? 'border-brand bg-brand text-brand-foreground'
                  : 'border-surface-border bg-surface text-foreground hover:border-brand/40 hover:bg-brand-soft'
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
              <span className="font-semibold">{option.label}</span>
              <span className={`text-xs ${selected ? 'text-brand-foreground' : 'text-muted'}`}>
                {option.band}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
