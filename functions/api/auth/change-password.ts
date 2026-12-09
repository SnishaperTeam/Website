import { hashPassword, newSalt, signJwt, timingSafeEqual } from '../../_shared/crypto'
import { readBody, requireUser, str } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import { fail, json, type Env } from '../../_shared/types'

export const onRequestPost = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env)
  if (auth instanceof Response) return auth

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const currentPassword = str(body.currentPassword)
  const newPassword = str(body.newPassword)

  if (auth.row.password_hash && !currentPassword) return fail('请输入当前密码')
  if (newPassword.length < 8) return fail('新密码至少 8 位')

  if (auth.row.password_hash) {
    // 按行内 kdf_iterations 验证当前密码（NULL 视为旧 100k 哈希）
    const iterations = auth.row.kdf_iterations ?? 100000
    const currentHash = await hashPassword(currentPassword, auth.row.password_salt, iterations)
    if (!timingSafeEqual(currentHash, auth.row.password_hash)) return fail('当前密码错误', 401)
  }

  const salt = newSalt()
  const passwordHash = await hashPassword(newPassword, salt)

  // 新密码 100k 哈希（Workers 上限）；session_epoch + 1 吊销全部旧凭证（web/管理/设备）
  const epoch = auth.row.session_epoch + 1
  await getDb(context.env).prepare(
    'UPDATE users SET password_hash = ?, password_salt = ?, kdf_iterations = 100000, session_epoch = ?, updated_at = datetime(\'now\') WHERE id = ?',
  )
    .bind(passwordHash, salt, epoch, auth.userId)
    .run()

  const token = await signJwt({ sub: auth.userId, email: auth.email }, context.env.JWT_SECRET, {
    epoch,
  })
  return json({ token })
}
