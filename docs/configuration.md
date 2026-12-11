# Configuration

All configuration is read from environment variables at startup. Empty values
are treated as unset. Invalid values stop the process with a message that names
the failing variable.

| Variable                     | Default                       | Purpose                                                              |
| ---------------------------- | ----------------------------- | -------------------------------------------------------------------- |
| `MCP_TRANSPORT`              | `stdio`                       | `stdio` or `http`                                                    |
| `MCP_HTTP_HOST`              | `127.0.0.1`                   | HTTP bind address                                                    |
| `MCP_HTTP_PORT`              | `3000`                        | HTTP port                                                            |
| `MCP_AUTH_TOKEN`             | unset                         | Bearer token, at least 32 characters; required for non-loopback HTTP |
| `MCP_HTTP_ALLOWED_HOSTS`     | bind host plus loopback names | Comma-separated incoming `Host` values                               |
| `MCP_HTTP_ALLOWED_ORIGINS`   | unset                         | Comma-separated browser origins                                      |
| `MCP_RATE_LIMIT_MAX`         | `60`                          | Requests per client per window                                       |
| `MCP_RATE_LIMIT_WINDOW_MS`   | `60000`                       | Rate limit window in milliseconds                                    |
| `NOTES_DIR`                  | `./notes`                     | Directory exposed to `read_note`                                     |
| `MCP_HTTP_ALLOWLIST`         | unset                         | Exact hostnames `http_get` may reach; empty disables the tool        |
| `MCP_REQUEST_TIMEOUT_MS`     | `5000`                        | Timeout for an HTTP fetch                                            |
| `MCP_MAX_OUTPUT_BYTES`       | `65536`                       | Maximum tool output in bytes                                         |
| `MCP_MAX_REQUEST_BODY_BYTES` | `1048576`                     | Maximum HTTP request body                                            |
| `LOG_LEVEL`                  | `info`                        | `trace`, `debug`, `info`, `warn`, `error`, `fatal` or `silent`       |

## Transport

`MCP_TRANSPORT=stdio` is the default. It needs no port or token and is the right
choice for a local MCP host.

`MCP_TRANSPORT=http` serves Streamable HTTP at `/mcp` and a health endpoint at
`/healthz`. The health endpoint is intentionally unauthenticated. Requests to
`/mcp` pass Host validation, Origin validation, optional bearer authentication
and a per-client rate limit before reaching the MCP handler.

## Host and Origin

The server validates the `Host` header against the bind host and loopback names
by default. When behind a proxy, set `MCP_HTTP_ALLOWED_HOSTS` to the public
hostname, without a scheme:

```bash
MCP_HTTP_HOST=0.0.0.0
MCP_HTTP_ALLOWED_HOSTS=mcp.example.com
MCP_HTTP_ALLOWED_ORIGINS=https://app.example.com
MCP_AUTH_TOKEN='...'
```

Leave `MCP_HTTP_ALLOWED_ORIGINS` empty for non-browser clients; requests without
an `Origin` header are allowed. Browser MCP clients need the exact origin, not a
wildcard.

## Notes

`read_note` accepts a flat note name such as `welcome` or `release-notes`, reads
the matching `.md` file under `NOTES_DIR`, and rejects path separators, traversal
and symlinks that leave the directory. The output is capped by
`MCP_MAX_OUTPUT_BYTES`.

## HTTP allowlist

`http_get` performs:

1. URL syntax validation.
2. Exact hostname allowlist matching.
3. DNS resolution and private-address rejection.
4. The request, with a timeout and a response size cap.
5. The same validation for each redirect, up to three redirects.

Only HTTPS URLs are accepted. An empty allowlist disables the tool.
