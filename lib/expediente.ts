import Anthropic, { toFile } from "@anthropic-ai/sdk";
import { get, del } from "@vercel/blob";
import { PDFDocument } from "pdf-lib";

export const PAGINAS_POR_PARTE = 40;
const client = new Anthropic();

// Una parte = un bloque de páginas de un archivo del expediente, subido a la Files API de Anthropic.
export type Parte = { id: string; fileId: string; archivo: string; tipoArchivo: "pdf" | "imagen" | "texto";
  desde: number; hasta: number; totalPaginas: number };

async function bytesDeBlob(pathname: string): Promise<Uint8Array> {
  const r = await get(pathname, { access: "private" });
  if (!r || !r.stream) throw new Error(`No se pudo leer ${pathname} del almacenamiento.`);
  return new Uint8Array(await new Response(r.stream).arrayBuffer());
}

async function subir(bytes: Uint8Array, nombre: string, tipo: string) {
  const f = await client.files.upload({
    file: await toFile(Buffer.from(bytes), nombre, { type: tipo }),
    expires_in_seconds: 14 * 24 * 3600,        // se borran solos a los 14 días
  });
  return f.id;
}

export async function preparar(blob: { pathname: string; nombre: string; contentType: string }): Promise<Parte[]> {
  const bytes = await bytesDeBlob(blob.pathname);
  const partes: Parte[] = [];
  const nombre = blob.nombre;
  if (blob.contentType === "application/pdf" || nombre.toLowerCase().endsWith(".pdf")) {
    let pdf: PDFDocument | null = null;
    try { pdf = await PDFDocument.load(bytes, { ignoreEncryption: true }); } catch { pdf = null; }
    const total = pdf?.getPageCount() ?? 0;
    if (!pdf || total <= PAGINAS_POR_PARTE) {
      partes.push({ id: crypto.randomUUID(), fileId: await subir(bytes, nombre, "application/pdf"), archivo: nombre,
        tipoArchivo: "pdf", desde: 1, hasta: total || 1, totalPaginas: total || 1 });
    } else {
      for (let ini = 0; ini < total; ini += PAGINAS_POR_PARTE) {
        const fin = Math.min(total, ini + PAGINAS_POR_PARTE);
        const nuevo = await PDFDocument.create();
        const pags = await nuevo.copyPages(pdf, Array.from({ length: fin - ini }, (_, k) => ini + k));
        pags.forEach(p => nuevo.addPage(p));
        const trozo = await nuevo.save();
        partes.push({ id: crypto.randomUUID(), fileId: await subir(trozo, `${nombre} (págs. ${ini + 1}-${fin})`, "application/pdf"),
          archivo: nombre, tipoArchivo: "pdf", desde: ini + 1, hasta: fin, totalPaginas: total });
      }
    }
  } else if (blob.contentType.startsWith("image/")) {
    partes.push({ id: crypto.randomUUID(), fileId: await subir(bytes, nombre, blob.contentType), archivo: nombre,
      tipoArchivo: "imagen", desde: 1, hasta: 1, totalPaginas: 1 });
  } else {
    partes.push({ id: crypto.randomUUID(), fileId: await subir(bytes, nombre, "text/plain"), archivo: nombre,
      tipoArchivo: "texto", desde: 1, hasta: 1, totalPaginas: 1 });
  }
  await del(blob.pathname).catch(() => undefined);   // el original no se guarda
  return partes;
}
