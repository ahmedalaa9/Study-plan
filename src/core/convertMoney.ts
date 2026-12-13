/**
 * @param amount - The amount to convert.must be a string with a comma as the decimal separator.
 * @param fractionDigits - The number of fraction digits to convert to. depends on the currency.
 * @returns The amount in minor units. returns null when the input is invalid
 */
export const parseAmountToMinor = (
  amount: string,
  fractionDigits: number,
): number | null => {
  const onlyDigits = /^\d+$/;

  if (!amount.includes(",")) return null;

  const parts = amount.split(",");
  if (parts.length !== 2) return null;

  const [intPart, fractionPart] = parts;
  if (intPart === undefined || fractionPart === undefined) return null;

  if (!onlyDigits.test(intPart)) return null;

  if (!onlyDigits.test(fractionPart)) return null;

  if (fractionPart.length > fractionDigits) return null;

  return (
    Number(intPart) * 10 ** fractionDigits +
    Number(fractionPart.padEnd(fractionDigits, "0"))
  );

  //  *****  another way to calculate the result without using padEnd   *****

  // const amountDigits = amount.replace(/,/g, "");
  //  return (
  //   Number(amountDigits) *
  //   Math.pow(10, fractionDigits - (fractionPart ? fractionPart.length : 0))  );
};
