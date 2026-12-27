import type pg from 'pg';

/** Bounded waits: a suspended or unreachable database must fail a request quickly, not hang it. */
export const poolLimits = { max: 5, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 10_000,
  statement_timeout: 15_000, query_timeout: 20_000 } as const;

/** Connection-level failures are an outage (503), not a bug in the request (500). */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = 'code' in error && typeof error.code === 'string' ? error.code : '';
  return /^(08|57P0|53)/.test(code)
    || ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'EPIPE'].includes(code)
    || /timeout exceeded when trying to connect|Connection terminated|compute time quota|exceeded the .*quota/i.test(error.message);
}

/** pg-pool already removes the broken idle client. Never print its connection details. */
export function handleIdlePoolErrors(pool: pg.Pool,
  log: (message: string) => void = (message) => { process.stderr.write(message); }): void {
  pool.on('error', () => { log('資料庫閒置連線中斷；已移除失效連線，後續請求將重新連線。\n'); });
}
