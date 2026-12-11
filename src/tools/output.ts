import type { CallToolResult } from '@modelcontextprotocol/server';

export function textResult(text: string): CallToolResult {
  return { content: [{ type: 'text', text }] };
}

export function structuredResult<T extends object>(
  data: T,
  text = JSON.stringify(data),
): { content: [{ type: 'text'; text: string }]; structuredContent: T } {
  return {
    content: [{ type: 'text', text }],
    structuredContent: data,
  };
}
