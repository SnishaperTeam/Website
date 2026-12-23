declare module 'cloudflare:sockets' {
  export function connect(
    address: string | { hostname: string; port: number },
    options?: { secureTransport?: 'off' | 'starttls' | 'tls'; allowHalfOpen?: boolean },
  ): {
    readable: ReadableStream<Uint8Array>
    writable: WritableStream<Uint8Array>
    startTls(): Promise<void>
    close(): Promise<void>
  }
}
