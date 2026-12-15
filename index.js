/**
 * Host half of dsh-codex-model-sync.
 *
 * Registers one exact authenticated Fetch route used only by this plugin's settings page.
 * The route is inert until the user checks or confirms; it schedules nothing.
 */
import { applySync, inspectSync } from './lib/sync-core.js'

export const name = 'dsh-codex-model-sync'
export const inject = ['connection']

const ROUTE = '/api/codex-model-sync'
const JSON_HEADERS = { 'cache-control': 'no-store' }

function fail(error, status = 500) {
  return Response.json(
    { ok: false, error: error instanceof Error ? error.message : String(error) },
    { status, headers: JSON_HEADERS },
  )
}

export function apply(ctx) {
  ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        if (request.method === 'GET') {
          return Response.json(inspectSync(), { headers: JSON_HEADERS })
        }
        if (request.method !== 'POST') return fail('不支持的请求方法。', 405)

        const text = await request.text()
        let body = {}
        if (text.length > 0) {
          try {
            body = JSON.parse(text)
          } catch {
            return fail('请求格式不正确。', 400)
          }
        }
        const action = typeof body?.action === 'string' ? body.action : 'check'
        if (action === 'check') return Response.json(inspectSync(), { headers: JSON_HEADERS })
        if (action === 'apply') return Response.json(applySync(), { headers: JSON_HEADERS })
        return fail('未知操作。', 400)
      } catch (error) {
        return fail(error)
      }
    },
  })
}
