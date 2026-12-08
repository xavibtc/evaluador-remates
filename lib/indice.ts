// Índice del expediente: une lo que dijo el indexador de cada parte y elige qué partes recibe cada especialista.
export type Parte = { id: string; fileId: string; archivo: string; tipoArchivo: "pdf" | "imagen" | "texto";
  desde: number; hasta: number; totalPaginas: number };
export type PiezaParte = { tipo: string; desde: number; hasta: number; fecha: string | null; descripcion: string; datos: string };
export type Pieza = PiezaParte & { archivo: string; parteId: string; pagDesde: number; pagHasta: number };
export type DocRef = { name: string; fileId: string; tipoArchivo: Parte["tipoArchivo"]; nota?: string };

export function unirIndice(partes: Parte[], indices: Record<string, { piezas?: PiezaParte[] } | null>): Pieza[] {
  const out: Pieza[] = [];
  for (const p of partes) {
    for (const z of indices[p.id]?.piezas ?? []) {
      const off = p.desde - 1;
      out.push({ ...z, archivo: p.archivo, parteId: p.id,
        pagDesde: Math.max(p.desde, off + (z.desde || 1)), pagHasta: Math.min(p.hasta, off + (z.hasta || z.desde || 1)) });
    }
  }
  return out;
}

const GRUPOS: Record<string, string[]> = {
  filtro: ["aviso_remate", "publicacion_periodico", "auto_fija_fecha_remate", "auto_aprueba_avaluo"],
  certificado: ["certificado_tradicion"],
  mercado: ["avaluo", "informe_secuestre", "diligencia_secuestro", "aviso_remate"],
  verificar: ["aviso_remate", "publicacion_periodico", "auto_fija_fecha_remate", "auto_aprueba_avaluo", "certificado_tradicion",
    "avaluo", "citacion_acreedores"],
};

// Devuelve las partes que contienen piezas del grupo, con una nota de qué páginas mirar.
export function docsPara(grupo: keyof typeof GRUPOS, partes: Parte[], piezas: Pieza[], max = 6): DocRef[] {
  const tipos = GRUPOS[grupo];
  const elegidas = piezas.filter(z => tipos.includes(z.tipo));
  const porParte = new Map<string, Pieza[]>();
  elegidas.forEach(z => porParte.set(z.parteId, [...(porParte.get(z.parteId) ?? []), z]));
  let ids = [...porParte.keys()];
  if (!ids.length && partes.reduce((s, p) => s + (p.hasta - p.desde + 1), 0) <= 40) ids = partes.map(p => p.id); // expediente pequeño
  return ids.slice(0, max).map(id => {
    const p = partes.find(x => x.id === id)!;
    const zs = porParte.get(id) ?? [];
    const nota = zs.length ? `Este bloque son las páginas ${p.desde}–${p.hasta} de "${p.archivo}". Mira sobre todo: ` +
      zs.map(z => `${z.tipo} en las páginas ${z.desde}–${z.hasta} del bloque (págs. ${z.pagDesde}–${z.pagHasta} del archivo)`).join("; ") +
      ". Al citar, usa la página del archivo." : `Páginas ${p.desde}–${p.hasta} de "${p.archivo}".`;
    return { name: `${p.archivo} (págs. ${p.desde}-${p.hasta})`, fileId: p.fileId, tipoArchivo: p.tipoArchivo, nota };
  });
}

export function faltantes(piezas: Pieza[], fechaRemate?: string | null): string[] {
  const hay = (t: string) => piezas.some(z => z.tipo === t);
  const f: string[] = [];
  if (!hay("aviso_remate") && !hay("publicacion_periodico")) f.push("No se encontró el aviso ni la publicación del remate.");
  else if (!hay("publicacion_periodico")) f.push("No se encontró la copia de la publicación en el periódico (art. 450).");
  if (!hay("certificado_tradicion")) f.push("No se encontró el certificado de tradición: súbelo aparte.");
  else if (fechaRemate) {
    const certs = piezas.filter(z => z.tipo === "certificado_tradicion" && z.fecha).map(z => z.fecha!).sort();
    const ult = certs[certs.length - 1];
    if (ult) {
      const dias = (new Date(fechaRemate).getTime() - new Date(ult).getTime()) / 86400000;
      if (dias > 31) f.push(`El certificado más reciente (${ult}) tiene más de un mes respecto a la fecha del remate (art. 450 exige uno expedido dentro del mes anterior).`);
    } else f.push("No se pudo leer la fecha de expedición del certificado.");
  }
  if (!hay("avaluo")) f.push("No se encontró el avalúo.");
  if (!hay("informe_secuestre") && !hay("diligencia_secuestro")) f.push("No se encontró informe del secuestre (ocupación desconocida).");
  return f;
}
