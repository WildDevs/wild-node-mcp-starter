import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import pino from 'pino';

import type { Config } from '../../src/config.js';
import type { ToolDependencies } from '../../src/server.js';
import { createServer } from '../../src/server.js';

export const silentLogger = pino({ level: 'silent' });

export function testConfig(overrides: Partial<Config> = {}): Config {
  return {
    transport: 'stdio',
    httpHost: '127.0.0.1',
    httpPort: 3000,
    authToken: undefined,
    allowedHosts: [],
    allowedOrigins: [],
    rateLimitMax: 60,
    rateLimitWindowMs: 60000,
    notesDir: new URL('../../notes', import.meta.url).pathname,
    httpAllowlist: [],
    requestTimeoutMs: 5000,
    maxOutputBytes: 65536,
    maxRequestBodyBytes: 1048576,
    logLevel: 'silent',
    ...overrides,
  };
}

export interface ConnectedTest {
  readonly client: Client;
  readonly server: ReturnType<typeof createServer>;
  close(): Promise<void>;
}

export async function connectTestServer(
  config: Config = testConfig(),
  dependencies: ToolDependencies = {},
): Promise<ConnectedTest> {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createServer(config, silentLogger, dependencies);
  await server.connect(serverTransport);
  const client = new Client({ name: 'wild-node-mcp-test', version: '0.1.0' });
  await client.connect(clientTransport);
  return {
    client,
    server,
    async close() {
      await client.close();
      await server.close();
    },
  };
}
