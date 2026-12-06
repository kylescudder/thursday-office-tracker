import { expect, test } from './fixtures'

// The office is in London, but a teammate's browser may not be. Weeks and
// their Thursdays are London's, whatever the browser's own time zone.
test.use({ timezoneId: 'America/Los_Angeles' })

test("history names London's Thursdays in a browser west of London", async ({
  page
}) => {
  await page.goto('/')
  const previousWeeks = page
    .getByRole('heading', { name: 'Previous Weeks' })
    .locator('xpath=../..')
  await expect(
    previousWeeks.getByRole('heading', { name: /^\w{3}, / })
  ).toHaveText(['Thu, Nov 5', 'Thu, Oct 29'])
})

test('the page moves on to the next Thursday at London midnight, not local midnight', async ({
  page
}) => {
  // Friday 00:00 in London is still Thursday afternoon in Los Angeles.
  await page.clock.setFixedTime(new Date('2026-11-13T00:00:00Z'))
  await page.goto('/')
  await expect(
    page.getByText('November 19, 2026', { exact: true })
  ).toBeVisible()
})
