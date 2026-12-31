import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const HERO_VIDEO_FILES: Record<string, string> = {
  himalayas: "hero-1-himalayas.mp4",
  pokhara: "hero-1-pokhara.mp4",
  kathmandu: "hero-1-kathmandu.mp4",
};

const bufferCache = new Map<string, { mtimeMs: number; bytes: Uint8Array }>();

async function loadVideoBuffer(id: string): Promise<Uint8Array | null> {
  const filename = HERO_VIDEO_FILES[id];
  if (!filename) return null;

  const filePath = path.join(process.cwd(), "public", "videos", filename);
  try {
    const fileStat = await stat(filePath);
    const cached = bufferCache.get(id);
    if (cached && cached.mtimeMs === fileStat.mtimeMs) {
      return cached.bytes;
    }

    const raw = await readFile(filePath);
    const bytes = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    bufferCache.set(id, { mtimeMs: fileStat.mtimeMs, bytes });
    return bytes;
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!HERO_VIDEO_FILES[id]) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const bytes = await loadVideoBuffer(id);
  if (!bytes) {
    return NextResponse.json({ error: "Video unavailable" }, { status: 404 });
  }

  const size = bytes.byteLength;
  const commonHeaders: Record<string, string> = {
    "Content-Type": "application/octet-stream",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400, immutable",
  };

  const range = request.headers.get("range");
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = Number.parseInt(match[1], 10);
      const end = match[2]
        ? Math.min(Number.parseInt(match[2], 10), size - 1)
        : size - 1;
      if (start < size && start <= end) {
        const slice = bytes.subarray(start, end + 1);
        return new Response(slice as unknown as BodyInit, {
          status: 206,
          headers: {
            ...commonHeaders,
            "Content-Range": `bytes ${start}-${end}/${size}`,
            "Content-Length": String(slice.byteLength),
          },
        });
      }
    }
  }

  return new Response(bytes as unknown as BodyInit, {
    status: 200,
    headers: {
      ...commonHeaders,
      "Content-Length": String(size),
    },
  });
}
