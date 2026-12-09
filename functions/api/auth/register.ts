import { hashPassword, newSalt, signJwt } from '../../_shared/crypto'
import { readBody, str } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import {
  fail,
  isValidEmail,
  json,
  newId,
  toPrivateUser,
  type Env,
  type UserRow,
} from '../../_shared/types'
import { verifyOtp } from '../../_shared/otp'

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const db = getDb(context.env)
  const email = str(body.email).toLowerCase()
  const password = str(body.password)
  const nickname = str(body.nickname) || email.split('@')[0]
  const otpCode = str(body.otpCode)

  if (!isValidEmail(email)) return fail('邮箱格式不正确')
  if (!/^\d{6}$/.test(otpCode)) return fail('请输入 6 位邮箱验证码')
  if (password.length < 8) return fail('密码至少 8 位')
  if (nickname.length < 2 || nickname.length > 24) return fail('昵称长度需在 2-24 个字符之间')

  const exists = await db.prepare('SELECT id FROM users WHERE email = ?')
    .bind(email)
    .first<{ id: string }>()
  if (exists) return fail('该邮箱已注册', 409)

  const otpError = await verifyOtp(db, email, 'register', otpCode, context.env.JWT_SECRET)
  if (otpError) return otpError

  const salt = newSalt()
  const passwordHash = await hashPassword(password, salt)
  const id = newId()

  // 新用户固定 100k 迭代（Workers 上限）；session_epoch 初始 0（依赖 T006 迁移后列存在）
  await db.prepare(
    'INSERT INTO users (id, email, password_hash, password_salt, nickname, kdf_iterations, session_epoch) VALUES (?, ?, ?, ?, ?, 100000, 0)',
  )
    .bind(id, email, passwordHash, salt, nickname)
    .run()

  const row = await db.prepare('SELECT * FROM users WHERE id = ?')
    .bind(id)
    .first<UserRow>()

  const token = await signJwt({ sub: id, email }, context.env.JWT_SECRET, { epoch: 0 })
  return json({ token, user: toPrivateUser(row as UserRow) }, 201)
}
