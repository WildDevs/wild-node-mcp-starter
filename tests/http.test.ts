import { Client } from '@modelcontextprotocol/client';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { afterEach, describe, expect, it } from 'vitest';

import { startHttpServer, type RunningHttpServer } from '../src/http.js';
import { createLogger } from '../src/logger.js';
import { testConfig } from './helpers/test-server.js';

const TOKEN = 'test-token-with-at-least-32-characters';
let running: RunningHttpServer | undefined;

afterEach(async () => {
  if (running !== undefined) {
    await running.close();
    running = undefined;
  }
});

describe('HTTP transport', () => {
  it('serves health without auth and protects MCP requests', async () => {
    running = await startHttpServer(
      testConfig({ httpPort: 0, authToken: TOKEN, rateLimitMax: 100 }),
      createLogger('silent'),
    );
    const base = `http://127.0.0.1:${running.port}`;

    const health = await fetch(`${base}/healthz`);
    expect(health.status).toBe(200);

    const denied = await fetch(`${base}/mcp`, { method: 'POST' });
    expect(denied.status).toBe(401);

    const badOrigin = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { origin: 'http://evil.example', authorization: `Bearer ${TOKEN}` },
    });
    expect(badOrigin.status).toBe(403);

    const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`), {
      requestInit: { headers: { authorization: `Bearer ${TOKEN}` } },
    });
    const client = new Client({ name: 'http-smoke', version: '0.1.0' });
    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      expect(tools).toHaveLength(4);
    } finally {
      await client.close();
    }
  });

  it('refuses a non-loopback bind without a token', async () => {
    await expect(
      startHttpServer(
        testConfig({ httpHost: '0.0.0.0', httpPort: 0, authToken: undefined }),
        createLogger('silent'),
      ),
    ).rejects.toThrow('MCP_AUTH_TOKEN');
  });

  it('rate-limits MCP requests per client', async () => {
    running = await startHttpServer(
      testConfig({ httpPort: 0, authToken: TOKEN, rateLimitMax: 1 }),
      createLogger('silent'),
    );
    const base = `http://127.0.0.1:${running.port}`;
    const headers = { authorization: `Bearer ${TOKEN}` };
    const first = await fetch(`${base}/mcp`, { method: 'POST', headers });
    expect(first.status).not.toBe(429);
    const second = await fetch(`${base}/mcp`, { method: 'POST', headers });
    expect(second.status).toBe(429);
    const third = await fetch(`${base}/mcp`, { method: 'POST' });
    expect(third.status).toBe(429);
  });
});
