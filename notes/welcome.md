# Welcome

This is a sample note for the read_note tool.

Replace it with your own Markdown notes. The server only reads files inside
the configured NOTES_DIR and rejects path traversal and symlink escapes.

# Security

The http_get tool is disabled until MCP_HTTP_ALLOWLIST contains an exact
hostname. Only HTTPS URLs are allowed, redirects are re-checked, and private,
loopback and metadata addresses are rejected.

# Tool contract

echo returns the input text. get_time returns an ISO timestamp and zone.
read_note returns the note title and body. http_get returns status, content
type and a truncated body from an allowlisted host.
