import type { Env } from '../_shared/types'

export const onRequest = async (
  context: { request: Request; env: Env; next: () => Promise<Response> },
) => {
  try {
    return await context.next()
  } catch (e) {
    console.error('api middleware failed', e)
    return new Response(
      JSON.stringify({ error: 'internal_error' }),
      { status: 500, headers: { 'Content-Type': 'application/json; charset=utf-8' } },
    )
  }
}
