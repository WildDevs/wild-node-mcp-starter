# Security policy

## Supported versions

The `main` branch is the supported version of this starter. Security fixes are
applied there first.

## Reporting a vulnerability

Do not open a public issue for a vulnerability. Use a private GitHub security
advisory:

https://github.com/WildDevs/wild-node-mcp-starter/security/advisories/new

Include the affected version or commit, a minimal reproduction and the impact.
Please allow time for a fix before public disclosure.

## Scope

In scope:

- Path traversal or symlink escape in `read_note`.
- SSRF, redirect bypass or allowlist bypass in `http_get`.
- Authentication, Host or Origin bypass in HTTP mode.
- Secret leakage through logs or error results.
- Denial of service caused by unbounded input, output or redirects.

Out of scope:

- Prompt injection in content that the server is explicitly designed to read.
  Report it if it crosses a boundary, such as executing a command or reading a
  path outside `NOTES_DIR`.
- Vulnerabilities in an MCP host or in a third-party model.
- Misconfiguration that disables the documented controls, such as binding to a
  public interface without a token or adding an overly broad allowlist.

## Handling secrets

Never include real tokens, authorization headers or private note contents in an
issue, advisory or test fixture. Use the placeholder values from
`.env.example`.

## Security model

The design, trust boundaries and residual risks are described in
[docs/threat-model.md](docs/threat-model.md).
