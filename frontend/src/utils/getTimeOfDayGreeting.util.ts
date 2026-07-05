export type TimeOfDay = 'morning' | 'afternoon' | 'evening';

export function getTimeOfDayGreeting(date: Date = new Date()): TimeOfDay {
  const hours = date.getHours();

  if (hours < 12) {
    return 'morning';
  }

  if (hours < 18) {
    return 'afternoon';
  }

  return 'evening';
}
