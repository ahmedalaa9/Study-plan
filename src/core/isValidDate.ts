export const isValidDate = (
  year: number,
  month: number,
  day: number,
): boolean => {
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

export const isInvalidDate = (date: string): boolean => {
  const correctDateFormat = /^\d{4}-\d{2}-\d{2}$/;

  const [year = 0, month = 0, day = 0] = date.split("-").map(Number);
  return !correctDateFormat.test(date) || !isValidDate(year, month, day);
};
