import path from 'node:path';

import { z } from 'zod';

const optionalSecret = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(32).optional(),
);

const envSchema = z.object({
  MCP_TRANSPORT: z.enum(['stdio', 'http']).default('stdio'),
  MCP_HTTP_HOST: z.string().min(1).default('127.0.0.1'),
  MCP_HTTP_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MCP_AUTH_TOKEN: optionalSecret,
  MCP_HTTP_ALLOWED_HOSTS: z.string().default(''),
  MCP_HTTP_ALLOWED_ORIGINS: z.string().default(''),
  MCP_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(100000).default(60),
  MCP_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60000),
  NOTES_DIR: z.string().default('./notes'),
  MCP_HTTP_ALLOWLIST: z.string().default(''),
  MCP_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(100).max(120000).default(5000),
  MCP_MAX_OUTPUT_BYTES: z.coerce
    .number()
    .int()
    .min(1024)
    .max(1024 * 1024)
    .default(65536),
  MCP_MAX_REQUEST_BODY_BYTES: z.coerce
    .number()
    .int()
    .min(1024)
    .max(8 * 1024 * 1024)
    .default(1024 * 1024),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent']).default('info'),
});

export interface Config {
  readonly transport: 'stdio' | 'http';
  readonly httpHost: string;
  readonly httpPort: number;
  readonly authToken: string | undefined;
  readonly allowedHosts: readonly string[];
  readonly allowedOrigins: readonly string[];
  readonly rateLimitMax: number;
  readonly rateLimitWindowMs: number;
  readonly notesDir: string;
  readonly httpAllowlist: readonly string[];
  readonly requestTimeoutMs: number;
  readonly maxOutputBytes: number;
  readonly maxRequestBodyBytes: number;
  readonly logLevel: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal' | 'silent';
}

function list(value: string): readonly string[] {
  return value
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const value = parsed.data;
  return {
    transport: value.MCP_TRANSPORT,
    httpHost: value.MCP_HTTP_HOST,
    httpPort: value.MCP_HTTP_PORT,
    authToken: value.MCP_AUTH_TOKEN,
    allowedHosts: list(value.MCP_HTTP_ALLOWED_HOSTS),
    allowedOrigins: list(value.MCP_HTTP_ALLOWED_ORIGINS),
    rateLimitMax: value.MCP_RATE_LIMIT_MAX,
    rateLimitWindowMs: value.MCP_RATE_LIMIT_WINDOW_MS,
    notesDir: path.resolve(process.cwd(), value.NOTES_DIR),
    httpAllowlist: list(value.MCP_HTTP_ALLOWLIST),
    requestTimeoutMs: value.MCP_REQUEST_TIMEOUT_MS,
    maxOutputBytes: value.MCP_MAX_OUTPUT_BYTES,
    maxRequestBodyBytes: value.MCP_MAX_REQUEST_BODY_BYTES,
    logLevel: value.LOG_LEVEL,
  };
}
