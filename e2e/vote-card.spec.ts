import { expect, test } from './fixtures'

// The vote card heading is a single tight line (leading-none). A class-merge
// change in a dependency once made it taller without any visible failure.
test('the vote card heading keeps its tight single-line height', async ({
  page
}) => {
  await page.goto('/')
  const heading = page.getByRole('heading', {
    name: 'Will you be in the office?'
  })
  await expect(heading).toBeVisible()
  await expect(heading).toHaveCSS('line-height', '24px')
})
