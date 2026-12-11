# Wild Node MCP Starter

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Discord](https://img.shields.io/badge/Discord-join%20the%20community-5865F2?logo=discord&logoColor=white)](https://discord.wild-devs.net)

A secure, production-minded MCP server template for TypeScript and Node.js. It
is built around the official `@modelcontextprotocol/server` v2 SDK, keeps the
application small, and makes the security boundaries visible.

## What it is for

MCP servers connect AI applications to tools, data and APIs. This template gives
that server a deliberate shape: one composition point, typed tools, predictable
errors and a deployment path that does not hide the risky parts.

It is intended for developers who want to expose a small set of capabilities to
Claude, Cursor, VS Code or another MCP host without starting from an empty
project or adopting a framework they cannot read.

## Design

- stdio as the default transport, with no port or token required.
- Optional Streamable HTTP for remote use, with bearer auth, Host/Origin
  validation, rate limits and an explicit reverse-proxy boundary.
- Four read-only tools: `echo`, `get_time`, `read_note` and an allowlisted
  `http_get`.
- Typed schemas, structured results, stable error codes, timeouts and output
  limits.
- Path containment for local notes and SSRF protection for HTTP calls.
- Protocol tests, shared cross-language contract fixtures, MCP Inspector smoke
  tests and a real-client check.
- Docker, graceful shutdown, structured stderr logging and a CI gate.

The server does not execute shell commands, write files or ship a tool
marketplace. It is a starting point for a deliberately small set of tools, not
a platform for arbitrary actions.

## Plan

The shared v1 plan covers the tool contract, threat model, acceptance criteria
and delivery path for both language starters:

[docs/plan.md](docs/plan.md)

## Sibling

The Python implementation lives at
[WildDevs/wild-python-mcp-starter](https://github.com/WildDevs/wild-python-mcp-starter).
Both repositories follow the same tool contract.

## Built by Wild Devs

Questions and feedback are welcome in the
[Discord](https://discord.wild-devs.net) or at
[wild-devs.net](https://wild-devs.net).

## License

MIT, see [LICENSE](LICENSE).
