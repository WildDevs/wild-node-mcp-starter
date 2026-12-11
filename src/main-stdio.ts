import { serveStdio } from '@modelcontextprotocol/server/stdio';

import type { Config } from './config.js';
import type { Logger } from './logger.js';
import { createServerFactory } from './server.js';

export function startStdioServer(config: Config, logger: Logger): { close(): Promise<void> } {
  return serveStdio(createServerFactory(config, logger), {
    onerror: (error) => logger.error({ err: error }, 'mcp stdio error'),
  });
}
