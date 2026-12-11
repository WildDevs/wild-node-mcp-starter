import { describe, expect, it } from 'vitest';

import { validateHttpUrl } from '../src/security/urls.js';

const publicResolver = async (): Promise<readonly string[]> => ['203.0.113.10'];
const loopbackResolver = async (): Promise<readonly string[]> => ['127.0.0.1'];

describe('URL allowlist', () => {
  it('accepts an allowlisted HTTPS host with a public address', async () => {
    const url = await validateHttpUrl('https://example.com/path', ['example.com'], publicResolver);
    expect(url.toString()).toBe('https://example.com/path');
  });

  it('rejects plain HTTP, credentials and unlisted hosts', async () => {
    await expect(
      validateHttpUrl('http://example.com/', ['example.com'], publicResolver),
    ).rejects.toMatchObject({ code: 'BLOCKED' });
    await expect(
      validateHttpUrl('https://user:pass@example.com/', ['example.com'], publicResolver),
    ).rejects.toMatchObject({ code: 'BLOCKED' });
    await expect(
      validateHttpUrl('https://other.example/', ['example.com'], publicResolver),
    ).rejects.toMatchObject({ code: 'BLOCKED' });
  });

  it('rejects private resolutions and empty allowlists', async () => {
    await expect(
      validateHttpUrl('https://example.com/', ['example.com'], loopbackResolver),
    ).rejects.toMatchObject({ code: 'BLOCKED' });
    await expect(validateHttpUrl('https://example.com/', [], publicResolver)).rejects.toMatchObject(
      {
        code: 'BLOCKED',
      },
    );
  });
});
