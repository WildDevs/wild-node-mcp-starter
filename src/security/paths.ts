import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';

import { ToolError } from '../errors.js';

const NOTE_NAME = /^[a-z0-9][a-z0-9_-]*$/i;

function isWithin(root: string, candidate: string): boolean {
  return candidate === root || candidate.startsWith(`${root}${path.sep}`);
}

async function canonicalRoot(root: string): Promise<string> {
  try {
    return await realpath(root);
  } catch {
    return path.resolve(root);
  }
}

export interface Note {
  readonly name: string;
  readonly title: string;
  readonly body: string;
}

export async function readNote(root: string, name: string, maxBytes: number): Promise<Note> {
  if (!NOTE_NAME.test(name)) {
    throw new ToolError(
      'BLOCKED',
      'Note names may contain only letters, digits, hyphens and underscores',
    );
  }

  const canonical = await canonicalRoot(root);
  const candidate = path.resolve(canonical, `${name}.md`);
  if (!isWithin(canonical, candidate)) {
    throw new ToolError('BLOCKED', 'The note path leaves the notes directory');
  }

  let resolved: string;
  try {
    resolved = await realpath(candidate);
  } catch {
    throw new ToolError('NOT_FOUND', 'Note not found');
  }
  if (!isWithin(canonical, resolved)) {
    throw new ToolError('BLOCKED', 'The note path leaves the notes directory');
  }

  const metadata = await stat(resolved);
  if (!metadata.isFile()) {
    throw new ToolError('NOT_FOUND', 'Note not found');
  }
  if (metadata.size > maxBytes) {
    throw new ToolError('BLOCKED', 'Note exceeds the output limit');
  }

  const body = await readFile(resolved, 'utf8');
  const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim();
  return {
    name,
    title: heading ?? name,
    body,
  };
}
