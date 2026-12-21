import { CURRENCY_DIGITS } from "../core/currencies";

const LOCALE = "en-US";
const UNKNOWN_CURRENCY_LABEL = "UNSUPPORTED CURRENCY";
export const formatMoney = (amountMinor: number, currency: string): string => {
  const digits = CURRENCY_DIGITS.get(currency);
  if (digits === undefined)
    return `${amountMinor} => ${UNKNOWN_CURRENCY_LABEL} : ${currency}`;

  const amount = amountMinor / 10 ** digits;

  const result = new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: currency,
  }).format(amount);

  return result;
};
