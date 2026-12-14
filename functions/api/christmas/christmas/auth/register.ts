import { readBody, str } from '../../../_shared/auth'
import { hashPassword, newSalt } from '../../../_shared/crypto'
import { getDb } from '../../../_shared/db'
import { fail, json, newId, type Env } from '../../../_shared/types'
import { checkRate, clientIp, rateLimited } from '../../../_shared/rateLimit'
import { signChristmasJwt } from '../_shared/owner'

// POST /api/christmas/auth/register → 昵称 + 密码即可（无邮箱）
export const onRequestPost = async (context: { request: Request; env: Env }) => {
  if (!checkRate(`xmasreg:${clientIp(context.request)}`, 5, 3600_000)) {
    return rateLimited(3600)
  }

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const nickname = str(body.nickname).trim()
  if (!nickname || nickname.length > 20) return fail('昵称需 1-20 个字符')
  const password = str(body.password)
  if (password.length < 6 || password.length > 72) return fail('密码至少 6 位')

  const db = getDb(context.env)
  const exists = await db.prepare('SELECT 1 FROM christmas_accounts WHERE nickname = ?')
    .bind(nickname)
    .first()
  if (exists) return fail('这个昵称已经被种树的人用啦', 409)

  const salt = newSalt()
  const passwordHash = await hashPassword(password, salt, 100000)
  const id = newId()
  await db.prepare(
    'INSERT INTO christmas_accounts (id, nickname, password_hash, password_salt, kdf_iterations) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(id, nickname, passwordHash, salt, 100000)
    .run()

  return json({
    token: await signChristmasJwt(id, context.env.JWT_SECRET),
    account: { id, nickname },
  }, 201)
}
