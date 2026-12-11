module.exports = {
  apps: [
    {
      name: 'wild-node-mcp',
      script: 'dist/main.js',
      instances: 1,
      exec_mode: 'fork',
      kill_timeout: 10000,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'production',
        MCP_TRANSPORT: 'http',
        MCP_HTTP_HOST: '127.0.0.1',
        MCP_HTTP_PORT: '3000',
        LOG_LEVEL: 'info',
      },
    },
  ],
};
