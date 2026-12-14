import { readBody, str } from '../../../_shared/auth'
import { hashPassword, timingSafeEqual } from '../../../_shared/crypto'
import { getDb } from '../../../_shared/db'
import { fail, json, type Env } from '../../../_shared/types'
import { checkRate, clientIp, rateLimited } from '../../../_shared/rateLimit'
import { signChristmasJwt } from '../_shared/owner'

interface AccountRow {
  id: string
  nickname: string
  password_hash: string
  password_salt: string
  kdf_iterations: number | null
}

// POST /api/christmas/auth/login → 昵称 + 密码
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  if (!checkRate(`xmaslogin:${clientIp(context.request)}`, 10, 60_000)) {
    return rateLimited(60)
  }

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const nickname = str(body.nickname).trim()
  const password = str(body.password)
  if (!nickname || !password) return fail('请填写昵称和密码')

  const row = await getDb(context.env)
    .prepare('SELECT id, nickname, password_hash, password_salt, kdf_iterations FROM christmas_accounts WHERE nickname = ?')
    .bind(nickname)
    .first<AccountRow>()
  if (!row) return fail('昵称或密码不正确', 401)

  const hash = await hashPassword(password, row.password_salt, row.kdf_iterations ?? 100000)
  if (!timingSafeEqual(hash, row.password_hash)) return fail('昵称或密码不正确', 401)

  return json({
    token: await signChristmasJwt(row.id, context.env.JWT_SECRET),
    account: { id: row.id, nickname: row.nickname },
  })
}
