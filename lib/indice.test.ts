import { test } from "node:test";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { unirIndice, docsPara, faltantes, type Parte } from "./indice.ts";

const partes: Parte[] = [
  { id: "a", fileId: "f1", archivo: "exp.pdf", tipoArchivo: "pdf", desde: 1, hasta: 40, totalPaginas: 95 },
  { id: "b", fileId: "f2", archivo: "exp.pdf", tipoArchivo: "pdf", desde: 41, hasta: 80, totalPaginas: 95 },
  { id: "c", fileId: "f3", archivo: "exp.pdf", tipoArchivo: "pdf", desde: 81, hasta: 95, totalPaginas: 95 },
];
const indices = {
  a: { piezas: [{ tipo: "demanda", desde: 1, hasta: 10, fecha: null, descripcion: "Demanda", datos: "" }] },
  b: { piezas: [{ tipo: "certificado_tradicion", desde: 5, hasta: 8, fecha: "2026-01-10", descripcion: "Cert", datos: "" }] },
  c: { piezas: [{ tipo: "aviso_remate", desde: 2, hasta: 2, fecha: "2026-10-01", descripcion: "Aviso", datos: "" }] },
};

test("páginas absolutas y selección por especialista", () => {
  const p = unirIndice(partes, indices);
  const cert = p.find(z => z.tipo === "certificado_tradicion")!;
  assert.equal(cert.pagDesde, 45); assert.equal(cert.pagHasta, 48);
  const d = docsPara("certificado", partes, p);
  assert.equal(d.length, 1); assert.equal(d[0].fileId, "f2"); assert.match(d[0].nota!, /45–48/);
  assert.equal(docsPara("filtro", partes, p)[0].fileId, "f3");
  const f = faltantes(p, "2026-11-05");
  assert.ok(f.some(x => x.includes("más de un mes")));
  assert.ok(f.some(x => x.includes("publicación")));
});

test("dividir un PDF de 95 páginas en bloques de 40", async () => {
  const doc = await PDFDocument.create();
  for (let i = 0; i < 95; i++) doc.addPage();
  const pdf = await PDFDocument.load(await doc.save());
  const tamaños: number[] = [];
  for (let ini = 0; ini < 95; ini += 40) {
    const fin = Math.min(95, ini + 40), n = await PDFDocument.create();
    (await n.copyPages(pdf, Array.from({ length: fin - ini }, (_, k) => ini + k))).forEach(x => n.addPage(x));
    tamaños.push((await PDFDocument.load(await n.save())).getPageCount());
  }
  assert.deepEqual(tamaños, [40, 40, 15]);
});
