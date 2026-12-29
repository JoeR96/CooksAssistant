import { randomUUID } from 'crypto';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { join } from 'path';

const uploadDir = process.env.UPLOAD_DIR || join(process.cwd(), 'data', 'uploads');

// SVG is left out because it can carry scripts and is served from this site.
const extensionByType: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
};
const typeByExtension = Object.fromEntries(
  Object.entries(extensionByType).map(([type, extension]) => [extension, type]),
);

export function isStorableImage(type: string) {
  return type in extensionByType;
}

/** Saves a photo and returns the path it is served from. */
export async function saveUpload(bytes: Buffer, type: string): Promise<string> {
  const name = `${randomUUID()}.${extensionByType[type]}`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, name), bytes);
  return `/uploads/${name}`;
}

export async function readUpload(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  const match = /^[0-9a-f-]{36}\.([a-z]+)$/.exec(name);
  const type = match && typeByExtension[match[1]];
  if (!type) return null;
  try {
    return { bytes: await readFile(join(uploadDir, name)), type };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}
