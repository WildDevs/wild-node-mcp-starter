# Contributing

Issues and pull requests are welcome. Keep changes small and explain the
security impact when a change touches transport handling, path resolution,
outbound requests or authentication.

## Development

```bash
npm install
npm run typecheck
npm test
npm run ci
```

`npm run ci` runs lint, formatting, type checking, the test suite, the build and
a production dependency audit. Add tests for behavior changes, especially for
input validation and failure paths.

## Style

- TypeScript strict mode; native ESM.
- Comments and documentation in English.
- No secrets, tokens or private data in the repository.
- Keep stdout free of logs; the stdio transport owns it.
- Update `docs/tools.md` when a tool schema or error code changes.
- Keep the shared contract in `tests/contract/cases.json` valid JSON with no
  environment-specific values.

## Commits

Use a short imperative subject. One logical change per commit is preferred.
