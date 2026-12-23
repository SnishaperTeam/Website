import { describe, expect, test } from 'bun:test'
import { signJwt } from '../functions/_shared/crypto'
import { resolveMainUserId } from '../functions/api/christmas/_shared/owner'
import type { Env } from '../functions/_shared/types'

const SECRET = 'test-secret'

interface MockState {
  user: Record<string, unknown> | null
  devices: string[]
  xmasAccount: string | null
}

function makeEnv(state: MockState): Env {
  const db = {
    prepare(sql: string) {
      const stmt = {
        bind(...values: unknown[]) {
          return {
            async first<T>() {
              if (sql.includes('FROM devices')) {
                return state.devices.includes(String(values[0])) ? ({ id: values[0] } as T) : null
              }
              if (sql.includes('FROM users')) return state.user as T | null
              if (sql.includes('FROM christmas_accounts')) {
                return state.xmasAccount === values[0] ? ({ id: values[0] } as T) : null
              }
              return null
            },
            async all<T>() {
              return { results: [] as T[] }
            },
            async run() {
              return {}
            },
          }
        },
        async first<T>() {
          return (sql.includes('FROM users') ? state.user : null) as T | null
        },
        async all<T>() {
          return { results: [] as T[] }
        },
        async run() {
          return {}
        },
      }
      return stmt
    },
  }
  return { DB: db, JWT_SECRET: SECRET } as unknown as Env
}

function bearer(token: string): Request {
  return new Request('https://example.test/api/christmas/my-trees', {
    headers: { Authorization: `Bearer ${token}` },
  })
}

describe('main JWT revocation on christmas routes', () => {
  test('valid session is accepted', async () => {
    const state: MockState = {
      user: { id: 'u1', banned: 0, session_epoch: 0 },
      devices: [],
      xmasAccount: null,
    }
    const token = await signJwt({ sub: 'u1', email: 'a@b.com' }, SECRET, { epoch: 0 })
    expect(await resolveMainUserId(bearer(token), makeEnv(state))).toBe('u1')
  })

  test('password change bumps session_epoch and rejects old JWT', async () => {
    const token = await signJwt({ sub: 'u1', email: 'a@b.com' }, SECRET, { epoch: 0 })
    const state: MockState = {
      user: { id: 'u1', banned: 0, session_epoch: 1 },
      devices: [],
      xmasAccount: null,
    }
    expect(await resolveMainUserId(bearer(token), makeEnv(state))).toBeNull()
  })

  test('revoked device jti rejects device JWT', async () => {
    const token = await signJwt({ sub: 'u1', email: 'a@b.com', jti: 'dev1' }, SECRET, { epoch: 0 })
    const state: MockState = {
      user: { id: 'u1', banned: 0, session_epoch: 0 },
      devices: [],
      xmasAccount: null,
    }
    expect(await resolveMainUserId(bearer(token), makeEnv(state))).toBeNull()
  })
})
