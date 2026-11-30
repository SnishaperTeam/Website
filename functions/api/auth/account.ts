import { hashPassword, timingSafeEqual } from '../../_shared/crypto'
import { readBody, requireUser, str } from '../../_shared/auth'
import { getDb } from '../../_shared/db'
import { deleteUserCascade } from '../../_shared/userDelete'
import { fail, json, type Env } from '../../_shared/types'

export const onRequestDelete = async (context: { request: Request; env: Env }) => {
  const auth = await requireUser(context.request, context.env)
  if (auth instanceof Response) return auth

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const password = str(body.password)

  // OAuth-only 用户（password_hash 为空）免密确认；有密码用户按行内 kdf_iterations 验证
  if (auth.row.password_hash) {
    if (!password) return fail('请输入密码以确认删除')
    const iterations = auth.row.kdf_iterations ?? 100000
    const hash = await hashPassword(password, auth.row.password_salt, iterations)
    if (!timingSafeEqual(hash, auth.row.password_hash)) return fail('密码错误', 401)
  }

  // 原子删号（Supabase 走 delete_user 函数单事务，含 otp_codes 按 email 清理——plan.md D1）
  await deleteUserCascade(getDb(context.env), context.env, auth.userId, auth.email)
  return json({ ok: true })
}
