import { z } from 'zod';

import { toolErrorResult } from '../errors.js';
import { readNote } from '../security/paths.js';
import { structuredResult } from './output.js';
import type { McpServer } from '@modelcontextprotocol/server';
import type { ToolContext } from './index.js';

const outputSchema = z.object({
  name: z.string(),
  title: z.string(),
  body: z.string(),
});

export function readNoteTool(server: McpServer, context: ToolContext): void {
  server.registerTool(
    'read_note',
    {
      title: 'Read note',
      description: 'Read a note by name from the configured notes directory.',
      inputSchema: z.object({
        name: z.string().min(1).max(128),
      }),
      outputSchema,
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      try {
        const note = await readNote(context.config.notesDir, name, context.config.maxOutputBytes);
        return structuredResult(note);
      } catch (error) {
        return toolErrorResult(error);
      }
    },
  );
}
