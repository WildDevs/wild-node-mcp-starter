import path from 'node:path';

import { Client } from '@modelcontextprotocol/client';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { describe, expect, it } from 'vitest';

describe('stdio transport', () => {
  it('serves a tool call over a real child process', async () => {
    const notesDir = path.resolve(import.meta.dirname, '../notes');
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ['--import', 'tsx', 'src/main.ts'],
      cwd: path.resolve(import.meta.dirname, '..'),
      env: {
        ...getDefaultEnvironment(),
        NOTES_DIR: notesDir,
        LOG_LEVEL: 'silent',
      },
      stderr: 'pipe',
    });
    const client = new Client({ name: 'stdio-smoke', version: '0.1.0' });
    try {
      await client.connect(transport);
      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name)).toContain('echo');
      const result = await client.callTool({
        name: 'echo',
        arguments: { message: 'over stdio' },
      });
      const first = result.content[0];
      expect(first?.type === 'text' ? first.text : undefined).toBe('over stdio');
    } finally {
      await client.close();
    }
  });
});
