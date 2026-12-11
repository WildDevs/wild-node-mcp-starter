import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { connectTestServer, testConfig } from '../helpers/test-server.js';

interface ContractCase {
  readonly name: string;
  readonly tool: string;
  readonly input: Record<string, unknown>;
  readonly expect: {
    readonly isError: boolean;
    readonly text?: string;
    readonly errorCode?: string;
    readonly structured?: Record<string, unknown>;
  };
  readonly mockHttp?: {
    readonly status?: number;
    readonly contentType?: string;
    readonly body?: string;
    readonly location?: string;
    readonly timeout?: boolean;
  };
}

interface ContractFile {
  readonly tools: readonly string[];
  readonly cases: readonly ContractCase[];
}

const contract = JSON.parse(
  await readFile(new URL('./cases.json', import.meta.url), 'utf8'),
) as ContractFile;

const resolver = async (): Promise<readonly string[]> => ['203.0.113.10'];

function responseFor(mock: ContractCase['mockHttp']): Promise<Response> {
  if (mock?.timeout === true) return new Promise<Response>(() => undefined);
  return Promise.resolve(
    new Response(mock?.body ?? null, {
      status: mock?.status ?? 200,
      headers: {
        ...(mock?.contentType === undefined ? {} : { 'content-type': mock.contentType }),
        ...(mock?.location === undefined ? {} : { location: mock.location }),
      },
    }),
  );
}

function textOf(result: { content?: readonly { type: string; text?: string }[] }): string {
  const first = result.content?.[0];
  return first?.type === 'text' ? (first.text ?? '') : '';
}

describe('shared tool contract', () => {
  it('advertises exactly the contract tools', async () => {
    const app = await connectTestServer();
    try {
      const { tools } = await app.client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual([...contract.tools].sort());
    } finally {
      await app.close();
    }
  });

  for (const testCase of contract.cases) {
    it(testCase.name, async () => {
      const fetchMock = async (): Promise<Response> => responseFor(testCase.mockHttp);
      const app = await connectTestServer(
        testConfig({
          httpAllowlist: ['example.com'],
          requestTimeoutMs: testCase.mockHttp?.timeout === true ? 100 : 5000,
        }),
        {
          fetch: fetchMock as unknown as typeof fetch,
          resolver,
        },
      );
      try {
        const result = await app.client.callTool({
          name: testCase.tool,
          arguments: testCase.input,
        });
        expect(result.isError ?? false).toBe(testCase.expect.isError);
        if (testCase.expect.isError) {
          expect(JSON.parse(textOf(result))).toMatchObject({
            code: testCase.expect.errorCode,
          });
        } else {
          if (testCase.expect.text !== undefined) {
            expect(textOf(result)).toBe(testCase.expect.text);
          }
          if (testCase.expect.structured !== undefined) {
            expect(result.structuredContent).toMatchObject(testCase.expect.structured);
          }
        }
      } finally {
        await app.close();
      }
    });
  }
});
