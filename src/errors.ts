import type { CallToolResult } from '@modelcontextprotocol/server';

export const TOOL_ERROR_CODES = [
  'INVALID_INPUT',
  'NOT_FOUND',
  'BLOCKED',
  'TIMEOUT',
  'UPSTREAM_ERROR',
  'INTERNAL',
] as const;

export type ToolErrorCode = (typeof TOOL_ERROR_CODES)[number];

export class ToolError extends Error {
  override readonly name = 'ToolError';
  readonly code: ToolErrorCode;

  constructor(code: ToolErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function toToolError(error: unknown): { code: ToolErrorCode; message: string } {
  if (error instanceof ToolError) {
    return { code: error.code, message: error.message };
  }
  return { code: 'INTERNAL', message: 'Internal server error' };
}

export function toolErrorResult(error: unknown): CallToolResult {
  const { code, message } = toToolError(error);
  return {
    content: [{ type: 'text', text: JSON.stringify({ code, message }) }],
    isError: true,
  };
}

export async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new ToolError('TIMEOUT', 'The operation exceeded its time limit'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([operation(controller.signal), timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
