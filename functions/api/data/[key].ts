import { requireUser } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import { fail, type Env } from '../../_shared/types'

// 用户 KV 数据（桌面端云同步）：
//   GET /api/data/:key → 返回存储的 JSON blob（404 表示无数据）
//   PUT /api/data/:key → body 即 JSON blob（上限 10MB）
const KEY_RE = /^[A-Za-z0-9_-]{1,64}$/
const MAX_VALUE_BYTES = 10 * 1024 * 1024

export const onRequestGet = async (context: {
  request: Request
  env: Env
  params: { key: string }
}) => {
  const auth = await requireUser(context.request, context.env)
  if (auth instanceof Response) return auth

  const key = decodeURIComponent(context.params.key)
  if (!KEY_RE.test(key)) return fail('key 格式不正确')

  const row = await getDb(context.env)
    .prepare('SELECT value FROM user_data WHERE user_id = ? AND key = ?')
    .bind(auth.userId, key)
    .first<{ value: string }>()
  if (!row) return fail('云端没有该数据', 404)

  return new Response(row.value, {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}

export const onRequestPut = async (context: {
  request: Request
  env: Env
  params: { key: string }
}) => {
  const auth = await requireUser(context.request, context.env)
  if (auth instanceof Response) return auth

  const key = decodeURIComponent(context.params.key)
  if (!KEY_RE.test(key)) return fail('key 格式不正确')

  const reader = context.request.body?.getReader()
  if (!reader) return fail('数据为空或超过 10MB 上限')
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > MAX_VALUE_BYTES) {
      await reader.cancel().catch(() => {})
      return fail('数据为空或超过 10MB 上限')
    }
    chunks.push(value)
  }
  if (!size) return fail('数据为空或超过 10MB 上限')
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  const value = new TextDecoder().decode(bytes)

  // 单语句原子 upsert（user_data 主键 (user_id, key)，Postgres/SQLite 两方言通用——spec FR-010）
  const db = getDb(context.env)
  await db.prepare(
    `INSERT INTO user_data (user_id, key, value) VALUES (?, ?, ?)
     ON CONFLICT(user_id, key) DO UPDATE SET
       value = excluded.value,
       updated_at = excluded.updated_at`,
  )
    .bind(auth.userId, key, value)
    .run()

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  })
}
