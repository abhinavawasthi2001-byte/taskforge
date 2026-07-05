const MONTH_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const DAY_YEAR = new Intl.DateTimeFormat('en-US', { day: 'numeric', year: 'numeric' });
const MONTH_DAY_YEAR = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

/** Formats the Mon–Sun week containing `date` as "Jul 4 – Jul 10, 2026". */
export function formatWeekRange(date: Date): string {
  const start = new Date(date);
  const diffToMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - diffToMonday);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);

  const sameMonth =
    start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear();

  return sameMonth
    ? `${MONTH_DAY.format(start)} – ${DAY_YEAR.format(end)}`
    : `${MONTH_DAY.format(start)} – ${MONTH_DAY_YEAR.format(end)}`;
}
