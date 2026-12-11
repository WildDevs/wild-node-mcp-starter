import { loadConfig } from './config.js';
import { createLogger } from './logger.js';
import { runHttpServer } from './main-http.js';
import { startStdioServer } from './main-stdio.js';

const config = loadConfig();
const logger = createLogger(config.logLevel);

if (config.transport === 'http') {
  await runHttpServer(config, logger);
} else {
  const server = startStdioServer(config, logger);
  const stop = async (): Promise<void> => {
    await server.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void stop());
  process.once('SIGTERM', () => void stop());
}
