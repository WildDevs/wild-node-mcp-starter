# Wild MCP Starters: v1 Plan

Status: Node and Python implementations complete; v0.1.0 release pending.

This is the shared v1 plan for two separate repositories:

| Repository                         | Runtime                 | Server SDK                         |
| ---------------------------------- | ----------------------- | ---------------------------------- |
| `WildDevs/wild-node-mcp-starter`   | Node.js 24+, TypeScript | `@modelcontextprotocol/server` 2.x |
| `WildDevs/wild-python-mcp-starter` | Python 3.12+            | `mcp` 2.x, `MCPServer`             |

The repositories stay separate. They share one tool contract, one security
baseline and one acceptance suite so users get the same server in either
language. The Node implementation is the reference; Python follows and must
pass the same contract fixtures.

## 1. Goal

Give a developer a small, production-minded MCP server they can copy, own and
extend. The starter should make the first working server fast without hiding
the protocol, and it should make the dangerous parts visible.

Success means a developer can:

1. copy the repository and install dependencies,
2. run the server over stdio,
3. connect it to Claude Desktop, Claude Code, Cursor or VS Code,
4. call a typed tool from the MCP Inspector,
5. add one real tool without reading the whole SDK,
6. deploy the optional HTTP transport with authentication and origin checks.

The starter is not a framework, a client, a tool marketplace or a no-code
generator. It uses the official SDK and keeps the application code small.

## 2. Product principles

- **Official SDK, thin adapter.** Do not reimplement JSON-RPC, discovery,
  sessions or schema validation.
- **Local first.** stdio is the default and needs no network, token or port.
- **Secure by default.** Read-only tools, no shell execution, allowlists for
  network access, path containment for files and stderr-only logging.
- **One contract, two languages.** Tool names, input schemas, output shapes and
  error codes match across Node and Python.
- **Copy and own.** No runtime dependency on a Wild Devs package. No hidden
  generator or upgrade service.
- **Small enough to read.** A new developer should be able to read the whole
  server in one sitting.
- **Boring operations.** Health check for HTTP, graceful shutdown, non-root
  container, pinned dependencies and CI.

## 3. Protocol and SDK baseline

- Target the MCP `2026-07-28` revision through SDK v2.
- Let the SDK serve 2025-era clients through its compatibility path; do not
  build a second protocol implementation.
- Pin exact SDK versions in both repositories. Record the supported protocol
  revision in the README and changelog.
- Node: `@modelcontextprotocol/server`, `@modelcontextprotocol/node` and
  `@modelcontextprotocol/client` (dev/test) from the 2.x line.
- Python: official `mcp` 2.x with `MCPServer`, not the standalone `fastmcp`
  package. The SDK's `MCPServer` is the supported high-level server.
- Do not adopt new protocol revisions automatically. A revision upgrade is a
  deliberate change with contract tests and a changelog entry.

## 4. Shared tool contract

v1 exposes four read-only tools. No tool writes files, runs commands or changes
external state.

| Tool        | Input               | Output                               | Purpose                          |
| ----------- | ------------------- | ------------------------------------ | -------------------------------- |
| `echo`      | `message: string`   | the same text                        | transport and client smoke test  |
| `get_time`  | `timezone?: string` | ISO 8601 timestamp, zone name        | deterministic SDK/schema demo    |
| `read_note` | `name: string`      | note title and body                  | path-safe local data access      |
| `http_get`  | `url: string`       | status, content type, truncated body | allowlisted, SSRF-resistant HTTP |

### 4.1 Output contract

- Successful tool results return human-readable `content` plus a
  `structuredContent` object with the same data.
- Text-only `echo` remains text-only; `get_time`, `read_note` and `http_get`
  return both.
- Tool failures use `isError: true` and a text payload:
  `{"code":"<CODE>","message":"<safe message>"}`. No stack traces, file paths,
  tokens or upstream response bodies in the error text.
- Protocol-level invalid arguments are rejected by the SDK schema before the
  handler runs.
- Shared error codes: `INVALID_INPUT`, `NOT_FOUND`, `BLOCKED`, `TIMEOUT`,
  `UPSTREAM_ERROR`, `INTERNAL`.
- Shared limits: 64 KiB maximum tool output, 5 second default tool timeout,
  1 MiB maximum HTTP request body.

### 4.2 Behaviour fixtures

Both repositories carry the same `tests/contract/cases.json`:

- `echo` with empty and unicode input.
- `get_time` in UTC and in a named zone.
- `read_note` for an existing note, a missing note, `../` traversal and an
  absolute path.
- `http_get` for an allowlisted host, a blocked host, a redirect to a blocked
  host, a timeout and an oversized response.
- Invalid input for every tool.
- `tools/list` contains exactly the four tools with matching names and required
  fields.

The fixture is the cross-language source of truth. A language implementation is
not done until every case passes.

## 5. Transports

### stdio (default)

- The default command is the server; no port, token or browser.
- stdout is reserved for protocol frames. All logs go to stderr.
- The process exits on EOF and handles SIGINT/SIGTERM with a bounded shutdown.
- Document the exact client configuration for Claude Desktop, Claude Code,
  Cursor and VS Code.

### Streamable HTTP (optional)

- Enabled with `MCP_TRANSPORT=http`; disabled by default.
- Bind to `127.0.0.1` unless `MCP_HTTP_HOST` explicitly changes it.
- Require `MCP_AUTH_TOKEN` (at least 32 characters) before listening on a
  non-loopback address. Static bearer token for v1; OAuth is not in scope.
- Validate `Host` and `Origin` on every request, including DNS-rebinding
  protection for localhost binds.
- Rate-limit per client, cap request bodies and enforce request timeouts.
- Terminate TLS at a reverse proxy; the server does not manage certificates.
- Provide `/healthz` for liveness. Do not expose tool listings or server
  metadata without authentication.
- State clearly in the README that a public deployment without TLS, a proxy and
  a token is unsupported.

## 6. Security baseline

The starter treats the model, its inputs and every upstream response as
untrusted.

| Threat                               | Control                                                                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Path traversal / symlink escape      | Resolve the note path against a fixed root, reject `..`, absolute paths and escapes after `realpath`; test all cases        |
| SSRF                                 | Exact host allowlist, HTTPS by default, no redirects to unlisted hosts, no access to loopback/link-local/metadata addresses |
| Shell injection                      | No shell or command execution in v1; do not add a shell tool                                                                |
| Prompt injection through tool output | Label external content as data, truncate it, never treat it as instructions; document the boundary                          |
| Secret leakage                       | Environment-only secrets, redact logs, never return tokens or configuration                                                 |
| Protocol corruption on stdio         | Never write logs to stdout; test that stdout contains only protocol frames                                                  |
| Unauthorized remote access           | Loopback default, mandatory bearer token for non-loopback, Host/Origin validation                                           |
| Resource exhaustion                  | Timeouts, output/body caps, rate limits, bounded concurrency                                                                |
| Supply chain                         | Exact pins, lockfile, dependency audit, CodeQL, secret scan, SBOM                                                           |
| Tool misuse                          | Read-only tools, clear descriptions, explicit annotations and no destructive actions                                        |

The README includes a short threat model and links to the longer document. The
starter must not imply that an MCP server is safe merely because it is small.

## 7. Repository layout

Both repositories use the same high-level shape:

```text
README.md
LICENSE
SECURITY.md
CONTRIBUTING.md
AGENTS.md                     optional instruction layer, copied from wild-agentic-starter
docs/
  plan.md                     this plan
  tool-contract.md            exact tool schemas and fixtures
  threat-model.md             assets, adversaries and controls
  clients.md                  Claude, Cursor, VS Code configurations
  deployment.md               stdio, HTTP, Docker and reverse proxy notes
src/
  server.*                    server factory and registration
  tools/                      one module per tool plus registry
  config.*                    typed environment configuration
  security/                   path, URL and auth helpers
  logging.*                   stderr-only structured logging
tests/
  unit/                       handlers and guards
  protocol/                   tools/list, tools/call, invalid input
  contract/cases.json         shared cross-language fixtures
  smoke/                      stdio process and HTTP tests
Dockerfile                    HTTP deployment only
.github/workflows/ci.yml      lint, typecheck, tests, build, audit
```

No ports-and-adapters ceremony. Tool modules may depend on small core helpers,
but the server factory is the only composition point.

## 8. Node implementation

- Node.js 24 and 26 in CI; native ESM; TypeScript 6.x pinned.
- Packages: `@modelcontextprotocol/server`, `@modelcontextprotocol/node`,
  `zod` v4, `pino`, `tsx`, `vitest`, ESLint with type-aware rules, Prettier.
- Dev dependency on `@modelcontextprotocol/client` for in-memory protocol tests.
- `src/server.ts` returns a fresh `McpServer`; `src/main-stdio.ts` calls the
  SDK stdio entry with the factory; `src/main-http.ts` mounts the SDK HTTP
  handler on Node's `http` server with the security middleware.
- Use `createMcpHandler` and `toNodeHandler`; do not rebuild transport
  plumbing. Keep the HTTP entry optional.
- npm with committed `package-lock.json`; Docker uses `npm ci`. pnpm can be
  added after v1 without changing the server.
- Scripts: `dev`, `start`, `lint`, `typecheck`, `test`, `test:contract`,
  `inspect`, `build`, `ci`.
- Tests cover tool handlers, registries, path/URL guards, protocol calls,
  stdio subprocess smoke and HTTP auth/origin/rate-limit paths.
- Docker image: `node:26-bookworm-slim`, multi-stage, non-root, production
  dependencies only, healthcheck for HTTP mode.
- CI: Node 24/26, npm ci, lint, typecheck, tests, contract fixtures, build,
  production audit, secret scan.

## 9. Python implementation

- Python 3.12+; CI on 3.12, 3.13 and 3.14.
- `uv` with committed `uv.lock`; `src/` layout; console script
  `wild-mcp-starter`.
- Packages: official `mcp` 2.x (`MCPServer`), `pydantic-settings`, `uvicorn`
  for HTTP, `ruff`, `pyright`, `pytest`, `pytest-asyncio`, `pip-audit`.
- Facade: `src/wild_mcp_starter/server.py` builds `MCPServer`; tools are typed
  functions registered on it. Default `run()` is stdio; HTTP uses the SDK's
  Streamable HTTP app served by uvicorn, with the same auth and origin guards.
- No standalone FastMCP dependency and no second server framework.
- Tests: `Client(server)` in-memory, stdio subprocess, ASGI HTTP tests,
  contract fixtures and path/URL guard tests.
- Docker image: `python:3.13-slim`, uv sync with frozen lock, non-root,
  healthcheck for HTTP.
- CI: uv sync --locked, ruff format/check, pyright, pytest, contract fixtures,
  build, pip-audit.

## 10. Delivery phases

### P0. Plan and repositories

- Write this plan.
- Create both public repositories with README, LICENSE and the plan.
- Set descriptions and topics.
- Acceptance: both repositories exist, the plan is committed and links to the
  sibling repository.

### P1. Skeleton and first tool

- Node and Python project skeletons, build, lint, tests and CI.
- `echo` over stdio, in-memory protocol test and MCP Inspector smoke.
- README quickstart for local use.
- Acceptance: fresh clone builds and `echo` works in Inspector on both
  languages; CI green.

### P2. Read-only data tools

- `get_time` and `read_note`.
- Path containment and symlink-escape tests.
- Shared contract cases for both tools.
- Acceptance: contract fixtures pass in both repositories; traversal is blocked.

### P3. HTTP tool and error model

- `http_get` with host allowlist, redirect and SSRF protections.
- Shared error codes, output limits and timeouts.
- Contract fixtures for allowed, blocked, timeout and oversized cases.
- Acceptance: blocked URLs never reach the network; errors are safe and stable.

### P4. Remote transport and operations

- Optional Streamable HTTP, bearer auth, Host/Origin checks, rate limits,
  health endpoint, graceful shutdown.
- Docker images and deployment documentation.
- Acceptance: HTTP is disabled by default; non-loopback requires a token;
  auth/origin/rate-limit tests pass; container runs as non-root.

### P5. Client validation and release

- Client setup for Claude Desktop, Claude Code, Cursor and VS Code.
- End-to-end test with at least one real client and the Inspector.
- SECURITY, CONTRIBUTING, threat model, changelog and v1.0.0 tags.
- Acceptance: a new user can go from clone to a tool call in under ten minutes;
  both repositories pass the same contract suite and publish release notes.

## 11. Definition of Done for v1

- stdio server works with at least one real MCP client and the Inspector.
- Four tools match the shared contract in both languages.
- All security tests pass: traversal, SSRF, stdout hygiene, auth and origin.
- HTTP mode is opt-in, authenticated, rate-limited and documented.
- CI is green on all supported runtimes; dependency and secret scans pass.
- README, threat model, client instructions and deployment notes are complete.
- No secrets, generated state or vendored `node_modules`/`.venv` in git.
- The server can be copied and understood without reading SDK internals.

## 12. Non-goals for v1

- MCP client or host implementation
- tool marketplace or plugin registry
- shell execution or arbitrary code tools
- OAuth 2.1, multi-tenant identity or enterprise SSO
- resources and prompts (planned after the tools contract is stable)
- multiple HTTP frameworks or transport adapters
- Kubernetes/Helm
- a no-code generator
- automatic protocol upgrades

## 13. Maintenance

- Pin SDK versions and protocol revision. Review upstream releases on a fixed
  cadence, not automatically.
- Keep the Node and Python contract fixtures identical; a change to one is a
  change to both.
- Security fixes ship as patch releases with a changelog entry.
- Deprecations get a migration note before removal.
- The Node implementation is the reference for behaviour; Python parity is
  part of every contract change.

## 14. Risks

- **Spec churn:** the MCP revision and SDK APIs move quickly. Mitigation:
  pinned versions, compatibility tests and a deliberate upgrade path.
- **Security liability:** a server that reads data and calls URLs can be
  dangerous. Mitigation: read-only defaults, allowlists, threat model and
  explicit warnings.
- **Cross-language drift:** two implementations diverge. Mitigation: shared
  fixtures and a parity gate in CI.
- **Scope creep:** a starter becomes a framework. Mitigation: four tools, two
  transports, no plugin system, no client.
- **False confidence:** users deploy HTTP without TLS. Mitigation: loopback
  default, token requirement and blunt deployment documentation.
