# Changelog

All notable changes to this project are documented in this file.

## [0.1.0]

### Added

- TypeScript MCP server on the official `@modelcontextprotocol/server` v2 SDK.
- stdio transport by default and optional Streamable HTTP with bearer auth,
  Host/Origin validation, per-client rate limits and request body limits.
- Four read-only tools: `echo`, `get_time`, `read_note` and `http_get`.
- Path containment for notes and SSRF protection for allowlisted HTTP requests.
- Structured tool errors, request timeouts and output limits.
- Protocol, security, transitive HTTP and shared contract tests.
- Docker image, PM2 configuration and GitHub Actions quality matrix.
- Configuration, client, deployment and threat-model documentation.
