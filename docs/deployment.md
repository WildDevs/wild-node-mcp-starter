# Deployment

## Docker

Build the image and provide a bearer token:

```bash
docker build -t wild-node-mcp .
docker run --rm -p 127.0.0.1:3000:3000 \
  -e MCP_AUTH_TOKEN='replace-with-at-least-32-characters' \
  -v "$PWD/notes:/app/notes:ro" \
  wild-node-mcp
```

The image runs the HTTP transport on `0.0.0.0:3000`. A token is mandatory
because the bind address is not loopback. Mount notes read-only and keep the
container on a private network behind a TLS proxy.

`GET /healthz` returns `200` with `{ "status": "ok" }` and does not require a
token. Use it for container and proxy health checks.

## PM2

`ecosystem.config.cjs` starts the HTTP transport with one process. Set the
secret in the environment, not in the file:

```bash
export MCP_AUTH_TOKEN='replace-with-at-least-32-characters'
pm2 start ecosystem.config.cjs
pm2 save
```

The HTTP rate limiter is held in process memory. Keep one instance unless the
rate limit is enforced at the proxy as well. PM2 sends `SIGINT` on stop and the
server closes the HTTP listener and MCP handler before exiting.

## Reverse proxy

Terminate TLS at the proxy and forward only `/mcp` and `/healthz` to the
loopback listener. Preserve the public `Host` header and set
`MCP_HTTP_ALLOWED_HOSTS` to that hostname.

Example nginx location:

```nginx
location /mcp {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_read_timeout 60s;
    client_max_body_size 1m;
}
```

Do not enable CORS with a wildcard. Set `MCP_HTTP_ALLOWED_ORIGINS` to the exact
browser origin when a browser MCP client is used.

## Operational checks

- Confirm the process starts with `MCP_AUTH_TOKEN` when the host is not
  loopback.
- Check `/healthz` from the proxy and from the host network.
- Keep `NOTES_DIR` outside the repository in production and mount it read-only.
- Leave `MCP_HTTP_ALLOWLIST` empty unless the server needs outbound HTTP.
- Watch for `401`, `403` and `429` responses; they indicate auth, Origin/Host or
  rate-limit policy rather than application errors.
