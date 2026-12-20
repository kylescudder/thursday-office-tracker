import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

// The app has no sign-in: anyone with the link can vote under a name they type.

// The squad card is the grandparent of its heading (heading, header, card).
const squad = (page: Page) =>
  page
    .getByRole('heading', { name: "This Week's Squad" })
    .locator('xpath=../..')

// The previous weeks card, found the same way.
const previousWeeks = (page: Page) =>
  page.getByRole('heading', { name: 'Previous Weeks' }).locator('xpath=../..')

// Notifications render a visible copy and a hidden announcer copy; match the visible one.
const toast = (page: Page, text: string) =>
  page.getByRole('listitem').filter({ hasText: text })

test('a teammate can vote for Thursday, see the squad and change their vote', async ({
  page
}) => {
  await page.goto('/')
  await page.getByLabel('Your Name').fill('Morgan Lee')
  await page.getByRole('button', { name: 'Sign me up' }).click()

  await expect(toast(page, 'Vote recorded!')).toBeVisible()
  await expect(
    squad(page).getByText('Morgan Lee', { exact: true })
  ).toBeVisible()
  await expect(squad(page).getByText('Sign me up 🔥')).toBeVisible()
  await expect(page.getByLabel('Your Name')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Sign me up' })).toBeDisabled()

  await page.getByRole('button', { name: 'Change your vote' }).click()
  await expect(page.getByLabel('Your Name')).toHaveValue('Morgan Lee')
  await expect(
    squad(page).getByText('Morgan Lee', { exact: true })
  ).toHaveCount(0)

  await page.getByRole('button', { name: 'No thank you' }).click()
  await expect(squad(page).getByText('No thank you 🏠')).toBeVisible()
  await expect(
    squad(page).getByText('Morgan Lee', { exact: true })
  ).toBeVisible()
})

test('a vote is not recorded without a name', async ({ page }) => {
  // The check is in the browser: no vote request may reach the API.
  let voteRequests = 0
  page.on('request', (request) => {
    if (request.url().includes('/api/trpc/votes.add')) voteRequests++
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'I could be convinced' }).click()

  await expect(toast(page, 'Hold up!')).toBeVisible()
  await expect(toast(page, 'Enter your name first, friend 👋')).toBeVisible()
  await expect(toast(page, 'Vote recorded!')).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'I could be convinced' })
  ).toBeEnabled()

  // A name made only of spaces counts as no name. Reload first so the earlier
  // notification can't satisfy this check (only one is shown at a time).
  await page.reload()
  await expect(toast(page, 'Hold up!')).toHaveCount(0)
  await page.getByLabel('Your Name').fill('   ')
  await page.getByRole('button', { name: 'Sign me up' }).click()
  await expect(toast(page, 'Hold up!')).toBeVisible()
  await expect(toast(page, 'Vote recorded!')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign me up' })).toBeEnabled()
  expect(voteRequests).toBe(0)
})

test('a failed vote says so, is not shown as recorded and can be retried', async ({
  page
}) => {
  // A deliberate boundary: the vote request fails at the network.
  await page.route('**/api/trpc/votes.add**', (route) => route.abort())

  await page.goto('/')
  await page.getByLabel('Your Name').fill('Riley Stone')
  await page.getByRole('button', { name: 'Sign me up' }).click()

  await expect(
    toast(page, 'Failed to record vote. Please try again.')
  ).toBeVisible()
  await expect(
    squad(page).getByText('Riley Stone', { exact: true })
  ).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign me up' })).toBeEnabled()

  // Once the network is back, the same vote goes through.
  await page.unroute('**/api/trpc/votes.add**')
  await page.getByRole('button', { name: 'Sign me up' }).click()
  await expect(toast(page, 'Vote recorded!')).toBeVisible()
  await expect(
    squad(page).getByText('Riley Stone', { exact: true })
  ).toBeVisible()
})

test('a failed vote change keeps the vote and can be retried', async ({
  page
}) => {
  await page.goto('/')
  await page.getByLabel('Your Name').fill('Casey Moore')
  await page.getByRole('button', { name: 'No thank you' }).click()
  await expect(
    squad(page).getByText('Casey Moore', { exact: true })
  ).toBeVisible()

  // A deliberate boundary: removing the vote fails at the network.
  await page.route('**/api/trpc/votes.remove**', (route) => route.abort())
  await page.getByRole('button', { name: 'Change your vote' }).click()
  await expect(
    toast(page, 'Failed to change vote. Please try again.')
  ).toBeVisible()
  await expect(
    squad(page).getByText('Casey Moore', { exact: true })
  ).toBeVisible()

  // The vote is still stored, not just still on screen.
  await page.reload()
  await expect(
    squad(page).getByText('Casey Moore', { exact: true })
  ).toBeVisible()
  await expect(squad(page).getByText('No thank you 🏠')).toBeVisible()

  await page.unroute('**/api/trpc/votes.remove**')
  await page.getByRole('button', { name: 'Change your vote' }).click()
  await expect(
    squad(page).getByText('Casey Moore', { exact: true })
  ).toHaveCount(0)
  await expect(page.getByLabel('Your Name')).toHaveValue('Casey Moore')
})

test('changing a vote clears it until a new vote is cast, even after a reload', async ({
  page
}) => {
  await page.goto('/')
  await page.getByLabel('Your Name').fill('Drew Patel')
  await page.getByRole('button', { name: 'Sign me up' }).click()
  await expect(
    squad(page).getByText('Drew Patel', { exact: true })
  ).toBeVisible()

  await page.getByRole('button', { name: 'Change your vote' }).click()
  await expect(
    squad(page).getByText('Drew Patel', { exact: true })
  ).toHaveCount(0)

  await page.reload()
  await expect(page.getByLabel('Your Name')).toHaveValue('Drew Patel')
  await expect(
    squad(page).getByText('Drew Patel', { exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'I could be convinced' })
  ).toBeEnabled()

  await page.getByRole('button', { name: 'I could be convinced' }).click()
  await expect(squad(page).getByText('I could be convinced 👥')).toBeVisible()
  await expect(
    squad(page).getByText('Drew Patel', { exact: true })
  ).toBeVisible()
})

test("a teammate's vote appears without refreshing", async ({
  page,
  browser
}) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: 'Will you be in the office?' })
  ).toBeVisible()

  // A second person, in their own browser session, votes.
  const teammate = await browser.newContext()
  try {
    const other = await teammate.newPage()
    await other.goto(new URL('/', page.url()).toString())
    await other.getByLabel('Your Name').fill('Quinn Hart')
    await other.getByRole('button', { name: 'Sign me up' }).click()
    await expect(toast(other, 'Vote recorded!')).toBeVisible()
  } finally {
    await teammate.close()
  }

  // The first page polls every 5 seconds, so allow one poll and some slack.
  await expect(
    squad(page).getByText('Quinn Hart', { exact: true })
  ).toBeVisible({ timeout: 10_000 })
  await expect(page.getByLabel('Your Name')).toBeVisible()
})

test('a vote can be cast with the keyboard alone', async ({ page }) => {
  // Earlier tests voted too; each test still starts with an empty current
  // week (e2e/fixtures.ts), asked of the real API.
  const current = await page.request.get('/api/trpc/votes.current')
  expect(
    ((await current.json()) as { result: { data: unknown[] } }).result.data
  ).toEqual([])

  await page.goto('/')
  await expect(page.getByLabel('Your Name')).toBeVisible()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Toggle theme' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Your Name')).toBeFocused()
  await page.keyboard.type('Avery Cole')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Sign me up' })).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(toast(page, 'Vote recorded!')).toBeVisible()
  await expect(
    squad(page).getByText('Avery Cole', { exact: true })
  ).toBeVisible()
})

test('a recorded vote and name survive a reload', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Your Name').fill('Jamie Ortiz')
  await page.getByRole('button', { name: 'I could be convinced' }).click()
  await expect(
    squad(page).getByText('Jamie Ortiz', { exact: true })
  ).toBeVisible()

  await page.reload()
  await expect(
    squad(page).getByText('Jamie Ortiz', { exact: true })
  ).toBeVisible()
  await expect(squad(page).getByText('I could be convinced 👥')).toBeVisible()
  await expect(page.getByLabel('Your Name')).toBeHidden()

  await page.getByRole('button', { name: 'Change your vote' }).click()
  await expect(page.getByLabel('Your Name')).toHaveValue('Jamie Ortiz')
})

test('previous weeks list who voted each week, by Thursday', async ({
  page
}) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'Previous Weeks' })
  ).toBeVisible()

  const october = previousWeeks(page).getByRole('heading', {
    name: 'Thu, Oct 29'
  })
  await expect(october).toBeVisible()
  await expect(october.locator('..')).toContainText('4 votes')
  await expect(
    previousWeeks(page).getByText('Alex Reid', { exact: true })
  ).toBeVisible()
  await expect(
    previousWeeks(page).getByText('Jordan Kim', { exact: true })
  ).toBeVisible()

  const november = previousWeeks(page).getByRole('heading', {
    name: 'Thu, Nov 5'
  })
  await expect(november).toBeVisible()
  await expect(november.locator('..')).toContainText('3 votes')
  await expect(
    previousWeeks(page).getByText('Taylor Brooks', { exact: true })
  ).toBeVisible()
  // Sam votes in both weeks, so the name appears twice.
  await expect(
    previousWeeks(page).getByText('Sam Okafor', { exact: true })
  ).toHaveCount(2)
  // Newest first.
  await expect(
    previousWeeks(page).getByRole('heading', { name: /^Thu, / })
  ).toHaveText(['Thu, Nov 5', 'Thu, Oct 29'])
})

test('this week has its own card, separate from previous weeks', async ({
  page
}) => {
  await page.goto('/')
  // With no votes yet, the card is still there and says so.
  await expect(squad(page)).toContainText('No votes yet this week')

  await page.getByLabel('Your Name').fill('Robin Vance')
  await page.getByRole('button', { name: 'Sign me up' }).click()
  await expect(
    squad(page).getByText('Robin Vance', { exact: true })
  ).toBeVisible()
  await expect(squad(page)).not.toContainText('No votes yet this week')

  // The current week stays out of the history, even after a reload.
  await page.reload()
  await expect(
    squad(page).getByText('Robin Vance', { exact: true })
  ).toBeVisible()
  await expect(
    previousWeeks(page).getByText('Robin Vance', { exact: true })
  ).toHaveCount(0)
  await expect(
    previousWeeks(page).getByRole('heading', { name: /^Thu, / })
  ).toHaveCount(2)
})

// Only the browser clock is fixed here; the server keeps real time, so these
// check the date shown. The server's week rule is covered in src/lib/week.test.ts.
for (const [moment, now, thursday] of [
  ['on a Friday', '2026-11-06T10:00:00Z', 'November 12, 2026'],
  ['on Thursday evening', '2026-11-12T23:59:00Z', 'November 12, 2026'],
  ['at midnight going into Friday', '2026-11-13T00:00:00Z', 'November 19, 2026']
] as const) {
  test(`the page names the coming Thursday ${moment}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(now))
    await page.goto('/')
    await expect(page.getByText(thursday, { exact: true })).toBeVisible()
  })
}
