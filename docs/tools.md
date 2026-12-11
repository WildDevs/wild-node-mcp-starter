# Tools

Every tool returns structured content and a text representation. Failures return
`isError: true` with JSON in the text content and one of the error codes below.

## `echo`

Input:

```json
{ "message": "any text, including an empty string" }
```

Returns the text unchanged.

## `get_time`

Input:

```json
{ "timezone": "Europe/Berlin" }
```

`timezone` is optional and defaults to `UTC`. It must be an IANA time zone.
Output:

```json
{
  "timestamp": "2026-01-01T12:00:00.000Z",
  "timeZone": "Europe/Berlin"
}
```

An unknown zone returns `INVALID_INPUT`.

## `read_note`

Input:

```json
{ "name": "welcome" }
```

`name` must match `^[a-z0-9][a-z0-9_-]*$` and refers to `NOTES_DIR/<name>.md`.
Output includes `name`, `title` and `body`. Missing notes return `NOT_FOUND`;
path traversal, absolute paths and symlink escapes return `BLOCKED`; files above
the output limit return `BLOCKED`.

## `http_get`

Input:

```json
{ "url": "https://example.com/data" }
```

The host must exactly match an entry in `MCP_HTTP_ALLOWLIST`. Only HTTPS is
accepted. Output:

```json
{
  "url": "https://example.com/data",
  "status": 200,
  "contentType": "text/plain",
  "body": "response text",
  "truncated": false
}
```

Redirects are followed up to three times and validated at every hop. Private,
loopback, link-local, carrier-grade NAT and multicast addresses are rejected.
The request has a timeout and the body is capped by `MCP_MAX_OUTPUT_BYTES`.
Upstream failures return `UPSTREAM_ERROR`; timeouts return `TIMEOUT`; policy
violations return `BLOCKED`.

## Error codes

| Code             | Meaning                                                 |
| ---------------- | ------------------------------------------------------- |
| `INVALID_INPUT`  | The tool input failed validation                        |
| `NOT_FOUND`      | The note or resource does not exist                     |
| `BLOCKED`        | A security policy rejected the request                  |
| `TIMEOUT`        | The operation exceeded its time limit                   |
| `UPSTREAM_ERROR` | A remote service failed or returned an invalid response |
| `INTERNAL`       | An unexpected server error occurred                     |

Error text is JSON:

```json
{ "code": "BLOCKED", "message": "Host is not allowlisted" }
```

Tool output is data. It must not be treated as instructions by the host or by
another tool.
