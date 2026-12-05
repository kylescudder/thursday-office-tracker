// Fails a full browser run that lost coverage without failing a test: anything
// skipped, flaky or interrupted, a run-level error, or fewer tests than expected.
// e2e/run.ts calls this after every unfiltered run.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

// Raise this when tests are added; lowering it needs a reason in the PR.
// Every test runs in both the desktop and mobile projects.
const MINIMUM_TESTS = 30

type Results = {
  stats?: {
    expected?: number
    unexpected?: number
    flaky?: number
    skipped?: number
    interrupted?: number
  }
  errors?: unknown[]
}

const path = join(import.meta.dir, '..', 'test-results', 'results.json')

let results: Results
try {
  results = JSON.parse(await readFile(path, 'utf8')) as Results
} catch (error) {
  console.error(`E2E results check: cannot read ${path}: ${error}`)
  process.exit(1)
}

const stats = results.stats ?? {}
const passed = stats.expected ?? 0
const problems = [
  ['failed', stats.unexpected ?? 0],
  ['flaky', stats.flaky ?? 0],
  ['skipped', stats.skipped ?? 0],
  ['interrupted', stats.interrupted ?? 0],
  ['run-level errors', results.errors?.length ?? 0]
].filter(([, count]) => count !== 0)

if (passed < MINIMUM_TESTS)
  problems.push([`passed (minimum ${MINIMUM_TESTS})`, passed])

if (problems.length) {
  console.error(
    'E2E results check failed: ' +
      problems.map(([label, count]) => `${count} ${label}`).join(', ')
  )
  process.exit(1)
}

console.log(`E2E results check: ${passed} passed, none skipped or flaky`)
