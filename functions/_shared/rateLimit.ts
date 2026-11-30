// per-IP 固定窗口内存限流（单 isolate 态：多 isolate 下非全局精确，
// 全局精确限流由 Cloudflare WAF 承担——见 spec/security-audit-fixes/deployment-checklist.md）
// shortcut: isolate 回收即清零，仅作纵深防御一层，无需持久化
interface CountWindow {
  count: number
  resetAt: number
}

const windows = new Map<string, CountWindow>()

export function clientIp(request: Request): string {
  return request.headers.get('cf-connecting-ip') || 'unknown'
}

export function checkRate(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  // 惰性清理过期窗口，防 Map 无限增长
  if (windows.size > 10000) {
    for (const [k, w] of windows) {
      if (w.resetAt <= now) windows.delete(k)
    }
  }
  const current = windows.get(key)
  if (!current || current.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (current.count >= limit) return false
  current.count += 1
  return true
}

export function rateLimited(retryAfterSec: number): Response {
  return new Response(JSON.stringify({ error: '请求过于频繁，请稍后再试' }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Retry-After': String(retryAfterSec),
    },
  })
}
