import type { Config } from './config.js';
import type { Logger } from './logger.js';
import { startHttpServer } from './http.js';

export async function runHttpServer(config: Config, logger: Logger): Promise<void> {
  const server = await startHttpServer(config, logger);
  logger.info({ port: server.port, host: config.httpHost }, 'MCP HTTP server listening');
  const stop = async (): Promise<void> => {
    logger.info('shutting down');
    await server.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void stop());
  process.once('SIGTERM', () => void stop());
}
