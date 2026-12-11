import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { Config } from '../config.js';
import type { Logger } from '../logger.js';
import type { HostResolver } from '../security/urls.js';
import { textResult } from './output.js';

export interface ToolContext {
  readonly config: Config;
  readonly logger: Logger;
  readonly fetch: typeof globalThis.fetch;
  readonly resolver: HostResolver | undefined;
}

export interface ToolDependencies {
  readonly fetch?: typeof globalThis.fetch;
  readonly resolver?: HostResolver;
}

export function echoTool(server: McpServer): void {
  server.registerTool(
    'echo',
    {
      title: 'Echo',
      description: 'Return the input text unchanged. Useful for transport checks.',
      inputSchema: z.object({
        message: z.string().max(4096),
      }),
      annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ message }) => textResult(message),
  );
}

export function registerTools(
  server: McpServer,
  context: ToolContext,
  register: readonly ((server: McpServer, context: ToolContext) => void)[],
): void {
  for (const tool of register) tool(server, context);
}
