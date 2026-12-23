const enc = new TextEncoder()

function bufToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function hexToBuf(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return out
}

function b64url(input: ArrayBuffer | string): string {
  const bytes = typeof input === 'string' ? enc.encode(input) : new Uint8Array(input)
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlToBuf(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4)
  const raw = atob(padded)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

export function randomHex(bytes: number): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  return bufToHex(arr.buffer as ArrayBuffer)
}

// iterations 参数化：100k 为基线（Workers WebCrypto 硬上限，>100000 抛 NotSupportedError）；
// 存量哈希验证时按行内 kdf_iterations 传入（NULL 视为 100000）
export async function hashPassword(
  password: string,
  saltHex: string,
  iterations = 100000,
): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: hexToBuf(saltHex), iterations },
    key,
    256,
  )
  return bufToHex(bits)
}

export function newSalt(): string {
  return randomHex(16)
}

// Constant-time compare for secrets (password hashes, HMACs)
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(input))
  return bufToHex(digest)
}

export interface JwtPayload {
  sub: string
  email: string
  jti?: string
  epoch?: number
  iat: number
  exp: number
}

async function hmacKey(secret: string, usage: KeyUsage): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    usage,
  ])
}

// 默认 TTL 7 天（spec FR-006：web/管理端 JWT ≤ 7 天）；设备凭证显式传 30 天
export async function signJwt(
  payload: { sub: string; email: string; jti?: string },
  secret: string,
  opts?: { ttlSeconds?: number; epoch?: number },
): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const ttlSeconds = opts?.ttlSeconds ?? 60 * 60 * 24 * 7
  const body = {
    ...payload,
    ...(opts?.epoch !== undefined ? { epoch: opts.epoch } : {}),
    iat: now,
    exp: now + ttlSeconds,
  }
  const data = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' })) + '.' + b64url(JSON.stringify(body))
  const key = await hmacKey(secret, 'sign')
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data))
  return data + '.' + b64url(sig)
}

export async function verifyJwt(token: string, secret: string): Promise<JwtPayload | null> {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  try {
    const key = await hmacKey(secret, 'verify')
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      b64urlToBuf(parts[2]),
      enc.encode(parts[0] + '.' + parts[1]),
    )
    if (!ok) return null
    const payload = JSON.parse(new TextDecoder().decode(b64urlToBuf(parts[1]))) as JwtPayload
    if (!payload.sub || payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}
