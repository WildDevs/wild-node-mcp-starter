import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

import { ToolError } from '../errors.js';

export type HostResolver = (hostname: string) => Promise<readonly string[]>;

const defaultResolver: HostResolver = async (hostname) => {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  return addresses.map((entry) => entry.address);
};

function isPrivateIpv4(address: string): boolean {
  const parts = address.split('.').map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return true;
  }
  const [a = 0, b = 0] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function isPrivateAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return isPrivateIpv4(address);
  if (family !== 6) return true;

  const normalized = address.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) return isPrivateIpv4(normalized.slice(7));
  return (
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  );
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa') ||
    (isIP(host) !== 0 && isPrivateAddress(host))
  );
}

export async function validateHttpUrl(
  input: string,
  allowlist: readonly string[],
  resolver: HostResolver = defaultResolver,
): Promise<URL> {
  if (allowlist.length === 0) {
    throw new ToolError(
      'BLOCKED',
      'http_get is disabled until MCP_HTTP_ALLOWLIST contains an exact hostname',
    );
  }

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new ToolError('INVALID_INPUT', 'url must be a valid absolute URL');
  }

  if (url.protocol !== 'https:') {
    throw new ToolError('BLOCKED', 'Only HTTPS URLs are allowed');
  }
  if (url.username !== '' || url.password !== '') {
    throw new ToolError('BLOCKED', 'URLs with embedded credentials are not allowed');
  }
  if (url.port !== '' && url.port !== '443') {
    throw new ToolError('BLOCKED', 'Only the default HTTPS port is allowed');
  }
  if (!allowlist.includes(url.hostname.toLowerCase())) {
    throw new ToolError('BLOCKED', 'The URL host is not in MCP_HTTP_ALLOWLIST');
  }
  if (isBlockedHostname(url.hostname)) {
    throw new ToolError('BLOCKED', 'The URL resolves to a blocked address');
  }

  let addresses: readonly string[];
  try {
    addresses = await resolver(url.hostname);
  } catch {
    throw new ToolError('BLOCKED', 'The URL host could not be resolved');
  }
  if (addresses.length === 0 || addresses.some((address) => isPrivateAddress(address))) {
    throw new ToolError('BLOCKED', 'The URL resolves to a blocked address');
  }

  return url;
}
