// A voting week runs from Friday 00:00 to Thursday 23:59 in London, so a vote
// always counts for the coming Thursday. On Friday at midnight the next
// Thursday's week starts empty. Everything here works in Europe/London
// explicitly, so the server's and each browser's own time zone don't matter.
export const TIME_ZONE = 'Europe/London'

const DAY = 86_400_000

const wallClockFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23'
})

// London's wall-clock time at an instant, written as if it were UTC.
function londonWallClock(instant: number): number {
  const parts = Object.fromEntries(
    wallClockFormat
      .formatToParts(instant)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)])
  )
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  )
}

// The London calendar date of an instant, as UTC midnight of that date.
function londonDate(instant: number): number {
  const wall = londonWallClock(instant)
  return wall - (((wall % DAY) + DAY) % DAY)
}

// The instant of London midnight on a date given as UTC midnight. Clocks
// change at 01:00 UTC, never at midnight, so the offset at UTC midnight of
// that date is London's offset at its midnight.
function londonMidnight(date: number): number {
  const offset = londonWallClock(date) - date
  return date - offset
}

// The week's key: its Friday at London midnight, in epoch milliseconds.
export function getWeekStart(date: Date): number {
  const today = londonDate(date.getTime())
  // Days since the most recent Friday: Fri 0, Sat 1, Sun 2, ... Thu 6.
  const sinceFriday = (new Date(today).getUTCDay() + 2) % 7
  return londonMidnight(today - sinceFriday * DAY)
}

// The Thursday a week's votes are for, at London midnight.
export function weekThursday(weekStart: number): Date {
  return new Date(londonMidnight(londonDate(weekStart) + 6 * DAY))
}

// A week's Thursday as London's calendar shows it, wherever the reader is.
export function formatWeekThursday(
  weekStart: number,
  options: Intl.DateTimeFormatOptions
): string {
  return weekThursday(weekStart).toLocaleDateString('en-US', {
    ...options,
    timeZone: TIME_ZONE
  })
}
