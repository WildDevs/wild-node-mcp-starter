import pino, { type Logger } from 'pino';

/**
 * stdio carries protocol frames on stdout. Every log line goes to stderr.
 */
export function createLogger(level: string): Logger {
  return pino(
    {
      level,
      redact: {
        paths: ['*.token', '*.authToken', '*.authorization', 'headers.authorization', 'url'],
        censor: '[redacted]',
      },
    },
    pino.destination({ dest: 2, sync: false }),
  );
}

export type { Logger };
