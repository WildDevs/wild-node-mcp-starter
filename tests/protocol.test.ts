import { describe, expect, it } from 'vitest';

import { connectTestServer, testConfig } from './helpers/test-server.js';

function textOf(result: { content?: readonly { type: string; text?: string }[] }): string {
  const first = result.content?.[0];
  return first?.type === 'text' ? (first.text ?? '') : '';
}

describe('MCP server protocol', () => {
  it('lists exactly the four read-only tools', async () => {
    const app = await connectTestServer();
    try {
      const { tools } = await app.client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual([
        'echo',
        'get_time',
        'http_get',
        'read_note',
      ]);
      for (const tool of tools) {
        expect(tool.annotations?.readOnlyHint).toBe(true);
      }
    } finally {
      await app.close();
    }
  });

  it('echoes text', async () => {
    const app = await connectTestServer();
    try {
      const result = await app.client.callTool({
        name: 'echo',
        arguments: { message: 'Grüße aus dem Test' },
      });
      expect(result.isError).not.toBe(true);
      expect(textOf(result)).toBe('Grüße aus dem Test');
    } finally {
      await app.close();
    }
  });

  it('returns structured time data', async () => {
    const app = await connectTestServer();
    try {
      const result = await app.client.callTool({
        name: 'get_time',
        arguments: { timezone: 'Europe/Berlin' },
      });
      expect(result.isError).not.toBe(true);
      const structured = result.structuredContent as { timestamp: string; timeZone: string };
      expect(structured.timeZone).toBe('Europe/Berlin');
      expect(Number.isNaN(Date.parse(structured.timestamp))).toBe(false);
    } finally {
      await app.close();
    }
  });

  it('rejects an unknown time zone as a tool error', async () => {
    const app = await connectTestServer();
    try {
      const result = await app.client.callTool({
        name: 'get_time',
        arguments: { timezone: 'Mars/Olympus' },
      });
      expect(result.isError).toBe(true);
      expect(JSON.parse(textOf(result))).toMatchObject({ code: 'INVALID_INPUT' });
    } finally {
      await app.close();
    }
  });

  it('reads a note and blocks path traversal', async () => {
    const app = await connectTestServer();
    try {
      const existing = await app.client.callTool({
        name: 'read_note',
        arguments: { name: 'welcome' },
      });
      expect(existing.isError).not.toBe(true);
      expect(existing.structuredContent).toMatchObject({ name: 'welcome', title: 'Welcome' });

      const missing = await app.client.callTool({
        name: 'read_note',
        arguments: { name: 'does-not-exist' },
      });
      expect(missing.isError).toBe(true);
      expect(JSON.parse(textOf(missing))).toMatchObject({ code: 'NOT_FOUND' });

      const traversal = await app.client.callTool({
        name: 'read_note',
        arguments: { name: '../secret' },
      });
      expect(traversal.isError).toBe(true);
      expect(JSON.parse(textOf(traversal))).toMatchObject({ code: 'BLOCKED' });
    } finally {
      await app.close();
    }
  });

  it('disables http_get when the allowlist is empty', async () => {
    const app = await connectTestServer(testConfig({ httpAllowlist: [] }));
    try {
      const result = await app.client.callTool({
        name: 'http_get',
        arguments: { url: 'https://example.com/' },
      });
      expect(result.isError).toBe(true);
      expect(JSON.parse(textOf(result))).toMatchObject({ code: 'BLOCKED' });
    } finally {
      await app.close();
    }
  });
});
