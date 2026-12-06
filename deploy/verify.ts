import { url } from '../src/server/database-url'
import { createDeploymentDatabase } from './database'

const sql = createDeploymentDatabase(url.toString())

const origin = process.env.VERIFY_ORIGIN || 'http://127.0.0.1:3000'
const name = `deployment-check-${crypto.randomUUID()}`
type Vote = { id: number; name: string; option: string }

async function request(path: string, status = 200, init?: RequestInit) {
  const response = await fetch(origin + path, {
    ...init,
    signal: AbortSignal.timeout(5000)
  })
  if (response.status !== status)
    throw new Error(`${path}: expected ${status}, received ${response.status}`)
  return response
}

// tRPC over HTTP: queries are GETs, mutations POST their input as JSON.
const query = async <T>(procedure: string) =>
  (
    (await (await request(`/api/trpc/${procedure}`)).json()) as {
      result: { data: T }
    }
  ).result.data
const mutate = async (procedure: string, input: unknown, status = 200) =>
  request(`/api/trpc/${procedure}`, status, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input)
  })
const vote = async (option: string) =>
  (
    (await (await mutate('votes.add', { name, option })).json()) as {
      result: { data: { id: number } }
    }
  ).result.data

try {
  const [permissions] = await sql`
    SELECT current_user AS role,
      has_schema_privilege(current_user, 'public', 'CREATE') AS can_create,
      rolsuper, rolcreatedb, rolcreaterole
    FROM pg_roles WHERE rolname = current_user
  `
  const expectedRole = new URL(process.env.DATABASE_URL!).username
  if (
    permissions?.role !== expectedRole ||
    !expectedRole.endsWith('_runtime') ||
    permissions.can_create ||
    permissions.rolsuper ||
    permissions.rolcreatedb ||
    permissions.rolcreaterole
  )
    throw new Error('Runtime database role is not restricted')

  const health = await request('/healthz')
  if (
    health.headers.get('X-Office-Tracker-Revision') !==
      process.env.OFFICE_TRACKER_REVISION ||
    health.headers.get('Cache-Control') !== 'no-store' ||
    ((await health.json()) as { ok?: unknown }).ok !== true
  )
    throw new Error('Health revision/cache headers are incorrect')

  const page = await (await request('/')).text()
  if (!page.includes('Thursday Office Vibes'))
    throw new Error('Frontend page is missing')
  const assets = [...page.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)]
  if (assets.length < 2) throw new Error('Built assets are missing')
  for (const [, asset] of assets) {
    if (!asset.startsWith('/assets/')) throw new Error('Unexpected asset path')
    const response = await request(asset)
    if (
      !response.headers
        .get('Content-Type')
        ?.includes(asset.endsWith('.css') ? 'text/css' : 'javascript')
    )
      throw new Error('Built asset has an unexpected content type')
  }
  const current = await request('/api/trpc/votes.current')
  if (
    current.headers.get('X-Office-Tracker-Revision') !==
      process.env.OFFICE_TRACKER_REVISION ||
    current.headers.get('Cache-Control') !== 'no-store'
  )
    throw new Error('API revision/cache headers are incorrect')
  const created = await vote('yes')
  if (!Number.isSafeInteger(created.id)) throw new Error('Vote ID is missing')
  const updated = await vote('could-be-convinced')
  if (updated.id !== created.id)
    throw new Error('Vote update created a duplicate')
  const votes = await query<Vote[]>('votes.current')
  const matches = votes.filter((entry) => entry.name === name)
  if (matches.length !== 1 || matches[0].option !== 'could-be-convinced')
    throw new Error('Vote was not stored correctly')
  const history = await query<{ votes: Vote[] }[]>('votes.history')
  // The current week has its own card; history holds previous weeks only.
  if (history.some((week) => week.votes.some((entry) => entry.name === name)))
    throw new Error('Vote history includes the current week')
  await mutate('votes.add', { name, option: 'invalid' }, 400)
  await mutate('votes.remove', { name })
  const [remaining] =
    await sql`SELECT count(*)::int AS count FROM votes WHERE name = ${name}`
  if (remaining.count !== 0) throw new Error('Vote deletion did not persist')
  console.log(
    'Frontend/assets, revision, voting/history/deletion and runtime permissions passed'
  )
} finally {
  try {
    // Remove only this run's unique fixture, including after an API check fails.
    await sql`DELETE FROM votes WHERE name = ${name}`
  } finally {
    await sql.end({ timeout: 1 })
  }
}
