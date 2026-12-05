// A voting week runs from Friday 00:00 to Thursday 23:59 in local time
// (Europe/London on the server), so a vote always counts for the coming
// Thursday. On Friday at midnight the next Thursday's week starts empty.

// The week's key: its Friday at local midnight, in epoch milliseconds.
export function getWeekStart(date: Date): number {
  const start = new Date(date)
  // Days since the most recent Friday: Fri 0, Sat 1, Sun 2, ... Thu 6.
  start.setDate(start.getDate() - ((start.getDay() + 2) % 7))
  start.setHours(0, 0, 0, 0)
  return start.getTime()
}

// The Thursday a week's votes are for, at local midnight.
export function weekThursday(weekStart: number): Date {
  const thursday = new Date(weekStart)
  thursday.setDate(thursday.getDate() + 6)
  return thursday
}
