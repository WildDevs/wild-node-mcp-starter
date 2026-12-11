import { mkdtemp, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { readNote } from '../src/security/paths.js';
import { ToolError } from '../src/errors.js';

describe('read_note path containment', () => {
  it('rejects traversal and absolute names', async () => {
    await expect(readNote('/tmp/notes', '../secret', 1024)).rejects.toMatchObject({
      code: 'BLOCKED',
    });
    await expect(readNote('/tmp/notes', '/etc/passwd', 1024)).rejects.toMatchObject({
      code: 'BLOCKED',
    });
  });

  it('rejects a symlink that escapes the notes root', async () => {
    const root = await mkdtemp(path.join(tmpdir(), 'mcp-notes-'));
    const outside = await mkdtemp(path.join(tmpdir(), 'mcp-outside-'));
    await writeFile(path.join(outside, 'secret.md'), '# Secret\nnope');
    await symlink(path.join(outside, 'secret.md'), path.join(root, 'leak.md'));

    await expect(readNote(root, 'leak', 1024)).rejects.toBeInstanceOf(ToolError);
    await expect(readNote(root, 'leak', 1024)).rejects.toMatchObject({ code: 'BLOCKED' });
  });
});
