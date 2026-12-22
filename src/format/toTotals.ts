import { formatMoney } from "./formatMoney";
import { CURRENCY_DIGITS } from "../core/currencies";
import type { TotalRow } from "./modelFormat";
const KNOWN_ORDER = [...CURRENCY_DIGITS.keys()];

const rank = (currency: string): number => {
  const position = KNOWN_ORDER.indexOf(currency);
  return position === -1 ? Infinity : position;
};

export const toTotals = (totals: Record<string, number>): TotalRow[] => {
  const rows = Object.entries(totals)
    .sort(([currencyA], [currencyB]) => {
      const t1 = rank(currencyA);
      const t2 = rank(currencyB);
      return t1 === t2 ? currencyA.localeCompare(currencyB) : t1 - t2;
    })
    .map(([currency, amount]) => ({
      currency,
      text: formatMoney(amount, currency),
    }));

  return rows;
};
