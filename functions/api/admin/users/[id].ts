import { requireAdmin, okJson, failJson, type AdminEnv } from '../../../_shared/adminAuth'
import { getDb } from '../../../_shared/db'
import { deleteUserCascade } from '../../../_shared/userDelete'

export const onRequestPost = async (context: {
  request: Request
  env: AdminEnv
  params: { id: string }
}) => {
  const denied = await requireAdmin(context.request, context.env)
  if (denied) return denied

  const id = context.params.id
  let action = ''
  try {
    const body = (await context.request.json()) as { action?: string }
    action = String(body.action || '')
  } catch {
    return failJson('invalid_json', 400)
  }
  if (action !== 'ban' && action !== 'unban') return failJson('invalid_action', 400)

  await getDb(context.env)
    .prepare('UPDATE users SET banned = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .bind(action === 'ban' ? 1 : 0, id)
    .run()

  return okJson({ id, banned: action === 'ban' })
}

export const onRequestDelete = async (context: {
  request: Request
  env: AdminEnv
  params: { id: string }
}) => {
  const denied = await requireAdmin(context.request, context.env)
  if (denied) return denied

  const id = context.params.id
  const db = getDb(context.env)

  // 删号需按 email 清理 otp_codes，先取邮箱；用户不存在则幂等返回
  const user = await db.prepare('SELECT email FROM users WHERE id = ?').bind(id).first<{ email: string }>()
  if (!user) return okJson({ id })

  // 原子删号（Supabase 走 delete_user 函数单事务——plan.md D1）
  await deleteUserCascade(db, context.env, id, user.email)

  return okJson({ id })
}
