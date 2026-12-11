/**
 * PM2 process definition for running the MCP server without Docker.
 *
 * Build first: npm ci && npm run build
 * Start:      pm2 start ecosystem.config.cjs
 *
 * Keep MCP_AUTH_TOKEN in the environment, not in this file.
 * The HTTP rate limiter is in process memory, so run one instance unless the
 * rate limit is also enforced by a reverse proxy.
 */
const path = require('node:path');

const authToken = process.env.MCP_AUTH_TOKEN?.trim();
const env = {
  NODE_ENV: 'production',
  MCP_TRANSPORT: process.env.MCP_TRANSPORT ?? 'http',
  MCP_HTTP_HOST: process.env.MCP_HTTP_HOST ?? '127.0.0.1',
  MCP_HTTP_PORT: process.env.MCP_HTTP_PORT ?? '3000',
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'info',
};

if (authToken) {
  env.MCP_AUTH_TOKEN = authToken;
}

module.exports = {
  apps: [
    {
      name: 'wild-node-mcp',
      cwd: __dirname,
      script: path.join(__dirname, 'dist/main.js'),
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 2000,
      kill_timeout: 10000,
      max_memory_restart: '256M',
      time: true,
      env,
    },
  ],
};
