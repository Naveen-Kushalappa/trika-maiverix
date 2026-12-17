// Daily provider-call counter and kill switch (FR6, NFR5.4, NFR5.5). The counter is one
// number with its UTC day, in process memory only: a best-effort guard; the hard limits are
// the provider's own balance and spend cap (FR6.3).

export interface Budget {
  /** The kill switch: no provider may be called at all. */
  isDisabled(): boolean;
  /**
   * Counts one provider call and returns true, or returns false when today's cap is
   * reached. Called immediately before a real call, so a skipped provider takes nothing.
   */
  tryTake(): boolean;
}

export interface BudgetOptions {
  cap: number;
  disabled: boolean;
  now: () => number;
}

function utcDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function createBudget(options: BudgetOptions): Budget {
  let day = utcDay(options.now());
  let count = 0;
  return {
    isDisabled: () => options.disabled,
    tryTake(): boolean {
      const today = utcDay(options.now());
      if (today !== day) {
        day = today;
        count = 0;
      }
      if (count >= options.cap) return false;
      count += 1;
      return true;
    },
  };
}
