# Threat model

This document describes the security boundaries of the template. It is a
starting point for a deployment-specific review, not a claim that the defaults
fit every environment.

## Assets

- Files under `NOTES_DIR` that `read_note` can reach.
- Responses from hosts in `MCP_HTTP_ALLOWLIST`.
- The HTTP bearer token and the MCP session itself.
- The availability of the host process and the client that trusts tool output.

## Trust boundaries

1. The MCP host and the server process. A local stdio server inherits the
   user's filesystem and network access; run it as a dedicated user when that
   matters.
2. The HTTP listener and the network. The default listener is loopback-only;
   non-loopback binds require a bearer token and explicit Host/Origin policy.
3. Tool output and the model. Notes and upstream HTTP bodies are untrusted data.
   They can contain instructions aimed at the model; the server labels them as
   data and never executes them.
4. The allowlisted upstream and DNS. An allowlisted hostname can resolve to a
   private address or change between checks; the server resolves and validates
   before each request and re-validates redirects.

## Threats and controls

### Prompt injection through tool output

A note or HTTP response tells the model to ignore its instructions, reveal
secrets or call another tool. The server cannot sanitize meaning, so it does not
pretend to. It returns content as data, keeps the tool set read-only, and tells
the host in the server instructions to treat tool output as data. Deployments
that mix untrusted content with privileged tools need host-side policy and
human review.

### Path traversal and symlink escape

`read_note` accepts flat names only, resolves the notes directory with
`realpath`, resolves the candidate file with `realpath`, and checks containment
again. Names with separators, absolute paths, `..`, and symlinks that leave the
root are rejected.

### SSRF and DNS rebinding

`http_get` requires an exact allowlisted hostname, HTTPS, a successful DNS
resolution, and a public address. Loopback, private, link-local, carrier-grade
NAT, multicast and unspecified ranges are rejected. Redirect targets go through
the same validation. The allowlist is empty by default, which disables outbound
requests entirely.

Residual risk: a public address can still be an attacker-controlled service,
and DNS answers can change after validation. Keep the allowlist narrow and do
not expose a general-purpose fetch tool.

### HTTP authentication and browser policy

A non-loopback bind refuses to start without `MCP_AUTH_TOKEN`. Tokens are
compared with a length check and `timingSafeEqual`. Host and Origin headers are
validated before the MCP handler runs. Bearer tokens are redacted from logs.
The health endpoint is unauthenticated by design and discloses only liveness.

### Resource exhaustion

Request bodies, tool output, notes and HTTP responses are bounded. HTTP requests
have a timeout and a per-client rate limit. Redirects are capped at three. The
rate limiter is in memory and per process; put a shared limit at the proxy when
running multiple instances.

### Transport and logging

stdio reserves stdout for protocol frames. Logs go to stderr. The logger redacts
token, authorization and URL fields. Avoid putting secrets in note names or
upstream URLs anyway; a future logging backend may handle fields differently.

### Supply chain

Dependencies are pinned in `package-lock.json`; CI runs a production dependency
audit. Review dependency updates and do not add tools that execute shell
commands without a separate threat review.

## Non-goals

The template does not provide multi-tenant isolation, a permission system for
individual tools, secret storage, or a sandbox for arbitrary code. It does not
protect a host that deliberately gives the model shell access. Those controls
belong in the host, the operating system or a dedicated service.

## Reporting

Report a vulnerability through the private advisory link in
[SECURITY.md](../SECURITY.md), not in a public issue.
