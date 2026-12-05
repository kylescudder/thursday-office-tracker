// Production runs in Europe/London (Dockerfile TZ); bun test defaults to UTC.
process.env.TZ = 'Europe/London'

import { expect, test } from 'bun:test'
import { getWeekStart, weekThursday } from './week'

const weekOf = (instant: string) =>
  new Date(getWeekStart(new Date(instant))).toISOString()
const thursdayOf = (instant: string) =>
  weekThursday(getWeekStart(new Date(instant))).toISOString()

test('a vote counts for the coming Thursday until Thursday ends', () => {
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

test('the week resets at midnight going into Friday', () => {
  expect(weekOf('2026-11-13T00:00:00Z')).toBe('2026-11-13T00:00:00.000Z')
  expect(thursdayOf('2026-11-13T00:00:00Z')).toBe('2026-11-19T00:00:00.000Z')
})

test('weeks start at London midnight across clock changes', () => {
  // Clocks go back on Sunday 25 October 2026: Friday 23 is still BST.
  expect(weekOf('2026-10-28T12:00:00Z')).toBe('2026-10-22T23:00:00.000Z')
  expect(thursdayOf('2026-10-28T12:00:00Z')).toBe('2026-10-29T00:00:00.000Z')
  // Just after midnight BST on Friday 23 October is already that week.
  expect(weekOf('2026-10-22T23:00:00Z')).toBe('2026-10-22T23:00:00.000Z')
  expect(weekOf('2026-10-22T22:59:59Z')).toBe('2026-10-15T23:00:00.000Z')

  // Clocks go forward on Sunday 28 March 2027: Friday 26 is GMT.
  expect(weekOf('2027-03-29T08:00:00Z')).toBe('2027-03-26T00:00:00.000Z')
  expect(thursdayOf('2027-03-29T08:00:00Z')).toBe('2027-03-31T23:00:00.000Z')
})

test('weeks run across the end of the year', () => {
  expect(weekOf('2026-12-31T23:00:00Z')).toBe('2026-12-25T00:00:00.000Z')
  expect(weekOf('2027-01-01T00:00:00Z')).toBe('2027-01-01T00:00:00.000Z')
  expect(thursdayOf('2027-01-01T00:00:00Z')).toBe('2027-01-07T00:00:00.000Z')
})
