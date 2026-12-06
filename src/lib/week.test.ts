import { afterAll, describe, expect, test } from 'bun:test'
import { formatWeekThursday, getWeekStart, weekThursday } from './week'

const weekOf = (instant: string) =>
  new Date(getWeekStart(new Date(instant))).toISOString()
const thursdayOf = (instant: string) =>
  weekThursday(getWeekStart(new Date(instant))).toISOString()

// The rule must not depend on the process or browser time zone: run every
// case in London, UTC, west of London and east of it.
const originalTimeZone = process.env.TZ
afterAll(() => {
  process.env.TZ = originalTimeZone
})

for (const zone of [
  'Europe/London',
  'UTC',
  'America/Los_Angeles',
  'Asia/Tokyo'
]) {
  describe(`with the local time zone set to ${zone}`, () => {
    const inZone = (run: () => void) => () => {
      process.env.TZ = zone
      run()
    }

    test(
      'a vote counts for the coming Thursday until Thursday ends',
      inZone(() => {
        // Friday 6 to Thursday 12 November 2026 (GMT, so London = UTC).
        for (const instant of [
          '2026-11-06T00:00:00Z', // Friday, midnight
          '2026-11-08T12:00:00Z', // Sunday
          '2026-11-09T09:00:00Z', // Monday
          '2026-11-12T23:59:59.999Z' // Thursday, last moment
        ]) {
          expect(weekOf(instant)).toBe('2026-11-06T00:00:00.000Z')
          expect(thursdayOf(instant)).toBe('2026-11-12T00:00:00.000Z')
        }
      })
    )

    test(
      'the week resets at midnight going into Friday',
      inZone(() => {
        expect(weekOf('2026-11-13T00:00:00Z')).toBe('2026-11-13T00:00:00.000Z')
        expect(thursdayOf('2026-11-13T00:00:00Z')).toBe(
          '2026-11-19T00:00:00.000Z'
        )
      })
    )

    test(
      'weeks start at London midnight across clock changes',
      inZone(() => {
        // Clocks go back on Sunday 25 October 2026: Friday 23 is still BST.
        expect(weekOf('2026-10-28T12:00:00Z')).toBe('2026-10-22T23:00:00.000Z')
        expect(thursdayOf('2026-10-28T12:00:00Z')).toBe(
          '2026-10-29T00:00:00.000Z'
        )
        // Just after midnight BST on Friday 23 October is already that week.
        expect(weekOf('2026-10-22T23:00:00Z')).toBe('2026-10-22T23:00:00.000Z')
        expect(weekOf('2026-10-22T22:59:59Z')).toBe('2026-10-15T23:00:00.000Z')

        // Clocks go forward on Sunday 28 March 2027: Friday 26 is GMT.
        expect(weekOf('2027-03-29T08:00:00Z')).toBe('2027-03-26T00:00:00.000Z')
        expect(thursdayOf('2027-03-29T08:00:00Z')).toBe(
          '2027-03-31T23:00:00.000Z'
        )
      })
    )

    test(
      'weeks run across the end of the year',
      inZone(() => {
        expect(weekOf('2026-12-31T23:00:00Z')).toBe('2026-12-25T00:00:00.000Z')
        expect(weekOf('2027-01-01T00:00:00Z')).toBe('2027-01-01T00:00:00.000Z')
        expect(thursdayOf('2027-01-01T00:00:00Z')).toBe(
          '2027-01-07T00:00:00.000Z'
        )
      })
    )

    test(
      "a week is named by London's Thursday",
      inZone(() => {
        const label = {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        } as const
        expect(
          formatWeekThursday(Date.parse('2026-10-23T00:00:00+01:00'), label)
        ).toBe('Thu, Oct 29')
        expect(
          formatWeekThursday(Date.parse('2027-03-26T00:00:00Z'), label)
        ).toBe('Thu, Apr 1')
      })
    )
  })
}
