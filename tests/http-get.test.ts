import { describe, expect, it, vi } from 'vitest';

import { connectTestServer, testConfig } from './helpers/test-server.js';

const publicResolver = async (): Promise<readonly string[]> => ['203.0.113.10'];

function textOf(result: { content?: readonly { type: string; text?: string }[] }): string {
  const first = result.content?.[0];
  return first?.type === 'text' ? (first.text ?? '') : '';
}

describe('http_get security', () => {
  it('fetches an allowlisted host with structured metadata', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response('hello from upstream', {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    });
    const config = testConfig({ httpAllowlist: ['example.com'] });
    const app = await connectTestServer(config, {
      fetch: fetchMock as unknown as typeof fetch,
      resolver: publicResolver,
    });
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://example.com/data' },
      });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({
        status: 200,
        contentType: 'text/plain',
        body: 'hello from upstream',
        truncated: false,
      });
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      await app.close();
    }
  });

  it('blocks hosts outside the allowlist without calling fetch', async () => {
    const fetchMock = vi.fn(async () => new Response('nope'));
    const app = await connectTestServer(testConfig({ httpAllowlist: ['example.com'] }), {
      fetch: fetchMock as unknown as typeof fetch,
      resolver: publicResolver,
    });
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://evil.example.net/' },
      });
      expect(result.isError).toBe(true);
      expect(JSON.parse(textOf(result))).toMatchObject({ code: 'BLOCKED' });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });

  it('re-checks redirects against the allowlist', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(null, {
        status: 302,
        headers: { location: 'https://evil.example.net/steal' },
      });
    });
    const app = await connectTestServer(testConfig({ httpAllowlist: ['example.com'] }), {
      fetch: fetchMock as unknown as typeof fetch,
      resolver: publicResolver,
    });
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://example.com/redirect' },
      });
      expect(result.isError).toBe(true);
      expect(JSON.parse(textOf(result))).toMatchObject({ code: 'BLOCKED' });
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      await app.close();
    }
  });

  it('times out a slow upstream', async () => {
    const fetchMock = vi.fn(() => new Promise<Response>(() => undefined));
    const app = await connectTestServer(
      testConfig({ httpAllowlist: ['example.com'], requestTimeoutMs: 100 }),
      {
        fetch: fetchMock as unknown as typeof fetch,
        resolver: publicResolver,
      },
    );
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://example.com/slow' },
      });
      expect(result.isError).toBe(true);
      expect(JSON.parse(textOf(result))).toMatchObject({ code: 'TIMEOUT' });
    } finally {
      await app.close();
    }
  });

  it('truncates an oversized upstream response', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response('x'.repeat(20000), {
        status: 200,
        headers: { 'content-type': 'text/plain' },
      });
    });
    const app = await connectTestServer(
      testConfig({ httpAllowlist: ['example.com'], maxOutputBytes: 2048 }),
      {
        fetch: fetchMock as unknown as typeof fetch,
        resolver: publicResolver,
      },
    );
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://example.com/large' },
      });
      expect(result.isError).not.toBe(true);
      expect(result.structuredContent).toMatchObject({ truncated: true });
    } finally {
      await app.close();
    }
  });
});
