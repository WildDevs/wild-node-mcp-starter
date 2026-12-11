import { z } from 'zod';

import { ToolError, toolErrorResult } from '../errors.js';
import { structuredResult } from './output.js';
import type { McpServer } from '@modelcontextprotocol/server';

const outputSchema = z.object({
  timestamp: z.string(),
  timeZone: z.string(),
});

export function getTimeTool(server: McpServer): void {
  server.registerTool(
    'get_time',
    {
      title: 'Current time',
      description: 'Return the current time in ISO 8601 format for an IANA time zone.',
      inputSchema: z.object({
        timezone: z.string().min(1).max(64).optional(),
      }),
      outputSchema,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      try {
        const timeZone = timezone?.trim() ?? 'UTC';
        try {
          new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
        } catch {
          throw new ToolError('INVALID_INPUT', `Unknown time zone: ${timeZone}`);
        }
        return structuredResult({
          timestamp: new Date().toISOString(),
          timeZone,
        });
      } catch (error) {
        return toolErrorResult(error);
      }
    },
  );
}
