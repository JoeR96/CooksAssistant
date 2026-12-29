import { readUpload } from '@/lib/storage/uploads';

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const upload = await readUpload((await params).name);
  if (!upload) return new Response('Not found', { status: 404 });

  return new Response(new Uint8Array(upload.bytes), {
    headers: {
      'Content-Type': upload.type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
