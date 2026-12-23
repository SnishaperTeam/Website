import { readBody, str } from '../../_shared/auth'
import { checkRate, clientIp, rateLimited } from '../../_shared/rateLimit'
import {
  failJson,
  issueAdminSession,
  okJson,
  resolveAdmin,
  type AdminEnv,
} from '../../_shared/adminAuth'
import { toPrivateUser } from '../../_shared/types'

const LOGIN_RATE_LIMIT = 10 // 次/分钟/IP

export const onRequestGet = async (context: { request: Request; env: AdminEnv }) => {
  const row = await resolveAdmin(context.request, context.env)
  if (!row) return failJson('unauthorized', 401)
  return okJson({ admin: true, user: toPrivateUser(row) })
}

export const onRequestPost = async (context: { request: Request; env: AdminEnv }) => {
  // per-IP 限流（防管理端爆破）
  if (!checkRate(`adminlogin:${clientIp(context.request)}`, LOGIN_RATE_LIMIT, 60_000)) {
    return rateLimited(60)
  }

  const body = await readBody(context.request)
  if (body instanceof Response) return body

  const email = str(body.email).toLowerCase()
  const password = str(body.password)
  if (!email || !password) return failJson('email_and_password_required', 400)

  const session = await issueAdminSession(email, password, context.env)
  if (!session) return failJson('invalid_credentials', 401)

  return okJson({ admin: true, ...session })
}
