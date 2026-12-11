import {
  createServer as createNodeServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';

import { createMcpHandler } from '@modelcontextprotocol/server';
import {
  hostHeaderValidation,
  localhostHostValidation,
  localhostOriginValidation,
  originValidation,
  toNodeHandler,
} from '@modelcontextprotocol/node';

import type { Config } from './config.js';
import type { Logger } from './logger.js';
import { bearerMatches } from './security/auth.js';
import { createServerFactory } from './server.js';

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

interface RateWindow {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private readonly windows = new Map<string, RateWindow>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  allow(key: string): boolean {
    const now = Date.now();
    const current = this.windows.get(key);
    if (current === undefined || current.resetAt <= now) {
      this.windows.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    if (current.count >= this.max) return false;
    current.count += 1;
    return true;
  }
}

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function isLoopback(host: string): boolean {
  return LOOPBACK_HOSTS.has(host.toLowerCase());
}

export interface RunningHttpServer {
  readonly port: number;
  close(): Promise<void>;
}

export async function startHttpServer(config: Config, logger: Logger): Promise<RunningHttpServer> {
  const loopback = isLoopback(config.httpHost);
  if (!loopback && config.authToken === undefined) {
    throw new Error('MCP_AUTH_TOKEN is required when MCP_HTTP_HOST is not loopback');
  }

  const allowedHosts =
    config.allowedHosts.length > 0
      ? [...config.allowedHosts]
      : loopback
        ? []
        : [config.httpHost.toLowerCase(), ...LOOPBACK_HOSTS];
  const allowedOrigins = config.allowedOrigins.length > 0 ? [...config.allowedOrigins] : [];

  const hostGuard =
    loopback && allowedHosts.length === 0
      ? localhostHostValidation()
      : hostHeaderValidation(allowedHosts);
  const originGuard =
    loopback && allowedOrigins.length === 0
      ? localhostOriginValidation()
      : originValidation(allowedOrigins);

  const handler = createMcpHandler(createServerFactory(config, logger), {
    maxRequestBodySize: config.maxRequestBodyBytes,
    onerror: (error) => logger.error({ err: error }, 'mcp http handler error'),
    logger: {
      debug: (...args: unknown[]) => logger.debug({ args }, 'mcp sdk debug'),
      warn: (...args: unknown[]) => logger.warn({ args }, 'mcp sdk warning'),
    },
  });
  const nodeHandler = toNodeHandler(handler);
  const limiter = new RateLimiter(config.rateLimitMax, config.rateLimitWindowMs);

  const server = createNodeServer((request: IncomingMessage, response: ServerResponse) => {
    const path = request.url?.split('?')[0] ?? '/';

    if (path === '/healthz') {
      json(response, 200, { status: 'ok' });
      return;
    }

    if (!hostGuard(request, response)) return;

    if (path !== '/mcp') {
      json(response, 404, { error: 'not_found' });
      return;
    }
    if (!originGuard(request, response)) return;

    const client = request.socket.remoteAddress ?? 'unknown';
    if (!limiter.allow(client)) {
      json(response, 429, { error: 'rate_limited' });
      return;
    }

    if (
      config.authToken !== undefined &&
      !bearerMatches(request.headers.authorization, config.authToken)
    ) {
      response.setHeader('www-authenticate', 'Bearer');
      json(response, 401, { error: 'unauthorized' });
      return;
    }

    void nodeHandler(request as unknown as Parameters<typeof nodeHandler>[0], response);
  });

  server.on('clientError', (error, socket) => {
    logger.warn({ err: error }, 'http client error');
    if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.httpPort, config.httpHost, () => {
      server.off('error', reject);
      resolve();
    });
  });

  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : config.httpPort;

  return {
    port,
    async close() {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error === undefined ? resolve() : reject(error)));
      });
      await handler.close();
    },
  };
}
