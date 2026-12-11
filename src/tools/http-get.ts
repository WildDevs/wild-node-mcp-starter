import { z } from 'zod';

import { ToolError, toolErrorResult, withTimeout } from '../errors.js';
import { validateHttpUrl } from '../security/urls.js';
import { structuredResult } from './output.js';
import type { McpServer } from '@modelcontextprotocol/server';
import type { ToolContext } from './index.js';

const outputSchema = z.object({
  url: z.string(),
  status: z.number().int(),
  contentType: z.string(),
  body: z.string(),
  truncated: z.boolean(),
});

const MAX_REDIRECTS = 3;

async function readBody(
  response: Response,
  maxBytes: number,
): Promise<{ body: string; truncated: boolean }> {
  if (response.body === null) {
    return { body: '', truncated: false };
  }
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value === undefined) continue;
      const remaining = maxBytes - total;
      if (remaining <= 0) {
        truncated = true;
        await reader.cancel();
        break;
      }
      const chunk = value.byteLength > remaining ? value.slice(0, remaining) : value;
      chunks.push(chunk);
      total += chunk.byteLength;
      if (chunk.byteLength < value.byteLength) {
        truncated = true;
        await reader.cancel();
        break;
      }
    }
  } finally {
    reader.releaseLock();
  }
  return {
    body: Buffer.concat(chunks).toString('utf8'),
    truncated,
  };
}

export function httpGetTool(server: McpServer, context: ToolContext): void {
  server.registerTool(
    'http_get',
    {
      title: 'HTTP GET',
      description:
        'Fetch a URL from an exact HTTPS hostname allowlist. Disabled when the allowlist is empty.',
      inputSchema: z.object({
        url: z.string().max(2048),
      }),
      outputSchema,
      annotations: { readOnlyHint: true, idempotentHint: false, openWorldHint: true },
    },
    async ({ url }) => {
      try {
        const result = await withTimeout(async (signal) => {
          let current = await validateHttpUrl(url, context.config.httpAllowlist, context.resolver);
          for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
            let response: Response;
            try {
              response = await context.fetch(current, {
                method: 'GET',
                redirect: 'manual',
                signal,
                headers: {
                  accept: 'text/*,application/json;q=0.9,*/*;q=0.1',
                  'user-agent': 'wild-node-mcp-starter/0.1',
                },
              });
            } catch {
              throw new ToolError('UPSTREAM_ERROR', 'The upstream request failed');
            }

            if (response.status >= 300 && response.status < 400) {
              const location = response.headers.get('location');
              if (location === null) {
                throw new ToolError('UPSTREAM_ERROR', 'The upstream redirect has no location');
              }
              if (redirects === MAX_REDIRECTS) {
                throw new ToolError('UPSTREAM_ERROR', 'Too many upstream redirects');
              }
              current = await validateHttpUrl(
                new URL(location, current).toString(),
                context.config.httpAllowlist,
                context.resolver,
              );
              continue;
            }

            const { body, truncated } = await readBody(
              response,
              Math.max(1024, context.config.maxOutputBytes - 2048),
            );
            return structuredResult({
              url: current.toString(),
              status: response.status,
              contentType: response.headers.get('content-type') ?? 'application/octet-stream',
              body,
              truncated,
            });
          }
          throw new ToolError('UPSTREAM_ERROR', 'Too many upstream redirects');
        }, context.config.requestTimeoutMs);
        return result;
      } catch (error) {
        return toolErrorResult(error);
      }
    },
  );
}
