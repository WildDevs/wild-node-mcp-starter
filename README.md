# Wild Node MCP Starter

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Discord](https://img.shields.io/badge/Discord-join%20the%20community-5865F2?logo=discord&logoColor=white)](https://discord.wild-devs.net)

A secure, production-minded MCP server starter for TypeScript and Node.js.
Built on the official `@modelcontextprotocol/server` v2 SDK, with stdio as the
default transport and optional Streamable HTTP for remote use.

**Status: planning.** The v1 plan is committed. Implementation starts with the
P1 skeleton; there are no install commands or code to run yet.

## What v1 will provide

- `AGENTS.md`-style project conventions and a small, readable server.
- stdio transport by default; no port, token or browser required.
- Optional Streamable HTTP with bearer auth, Host/Origin validation, rate
  limits and an explicit reverse-proxy boundary.
- Four read-only tools: `echo`, `get_time`, `read_note` and an allowlisted
  `http_get`.
- Typed schemas, structured results, stable error codes, timeouts and output
  limits.
- Path containment for local notes and SSRF protection for HTTP calls.
- Protocol tests, shared cross-language contract fixtures, MCP Inspector smoke
  tests and at least one real-client check.
- Docker, graceful shutdown, structured stderr logging and a CI gate.

## What v1 is not

A client or host, a tool marketplace, a shell execution environment, an OAuth
provider, a Kubernetes setup or a no-code generator. See the plan for the full
non-goals.

## Plan

The shared v1 plan covers the tool contract, threat model, acceptance criteria
and delivery phases for both language starters:

[docs/plan.md](docs/plan.md)

## Sibling

The Python implementation lives at
[WildDevs/wild-python-mcp-starter](https://github.com/WildDevs/wild-python-mcp-starter).
Both repositories must pass the same tool-contract fixtures.

## Development status

- P0: plan and repositories
- P1: skeleton, first `echo` tool, tests and CI
- P2: read-only data tools
- P3: allowlisted HTTP tool and error contract
- P4: optional HTTP transport and operations
- P5: client validation, docs and v1.0.0

## Built by Wild Devs

Questions and feedback are welcome in the
[Discord](https://discord.wild-devs.net) or at
[wild-devs.net](https://wild-devs.net).

## License

MIT, see [LICENSE](LICENSE).
