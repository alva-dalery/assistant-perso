import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ROOTS = [
  "Accident péroné",
  "Résiliation carte BNC",
  "Litige Maman - Faux banquier",
  "Litige Maman - Panneaux solaires",
];

const MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const relPath = searchParams.get("path")?.trim() ?? "";

  if (!relPath || relPath.includes("\0")) {
    return NextResponse.json({ error: "Chemin de fichier manquant." }, { status: 400 });
  }

  const normalized = path.posix.normalize(relPath).replace(/^\/+/, "");
  const isAllowed = ALLOWED_ROOTS.some(
    (root) => normalized === root || normalized.startsWith(`${root}/`)
  );

  if (!isAllowed || normalized.includes("..")) {
    return NextResponse.json({ error: "Accès non autorisé à ce chemin." }, { status: 403 });
  }

  const workspaceRoot = process.cwd();
  const absPath = path.resolve(workspaceRoot, normalized);
  if (!absPath.startsWith(workspaceRoot + path.sep)) {
    return NextResponse.json({ error: "Chemin invalide." }, { status: 403 });
  }

  try {
    let targetPath = absPath;
    try {
      await fs.stat(targetPath);
    } catch {
      const nfdPath = path.resolve(workspaceRoot, normalized.normalize("NFD"));
      const nfcPath = path.resolve(workspaceRoot, normalized.normalize("NFC"));
      try {
        await fs.stat(nfdPath);
        targetPath = nfdPath;
      } catch {
        await fs.stat(nfcPath);
        targetPath = nfcPath;
      }
    }

    const stat = await fs.stat(targetPath);
    if (!stat.isFile()) {
      return NextResponse.json({ error: "Le chemin ne pointe pas vers un fichier." }, { status: 404 });
    }

    const buffer = await fs.readFile(targetPath);
    const ext = path.extname(targetPath).toLowerCase();
    const contentType = MIME_MAP[ext] ?? "application/octet-stream";
    const filename = path.basename(targetPath).replace(/[^\w.\- ()éèêàâùûôîç]/gi, "_");
    const inline =
      ext === ".pdf" ||
      ext === ".jpg" ||
      ext === ".jpeg" ||
      ext === ".png" ||
      ext === ".webp" ||
      ext === ".gif" ||
      ext === ".html" ||
      ext === ".md" ||
      ext === ".txt";

    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${filename}"`,
        "Cache-Control": "private, max-age=60",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
  }
}
