import { analizar, SUPUESTOS, type Analisis, type Caso, type Estado, type Mercado, type Ocupacion } from "./calc";

export type Uso = { input: number; output: number; cacheRead: number; cacheWrite: number; searches: number; usd: number };
export type PasoResultado<T> = { markdown: string; json: T | null; uso: Uso };

export type Filtro = {
  datos?: { juzgado?: string; radicado?: string; ciudad?: string; fecha_remate?: string; hora?: string; modalidad?: string;
    demandante?: string; demandado?: string; tipo_proceso?: string;
    inmuebles?: { nombre?: string; matricula?: string; direccion?: string; avaluo?: number; area_privada_m2?: number | null; pagina?: string }[];
    cuenta_deposito?: string | null; correo_ofertas?: string | null; correo_expediente?: string | null; enlace_expediente?: string | null;
    secuestre?: string | null; fecha_publicacion?: string | null };
  art450?: { requisito: string; cumple: boolean | null; nota: string }[];
  errores_aviso?: string[];
  filtro?: { en_zona?: boolean; valor_m2_sector?: number | null; fuente_m2?: string | null; valor_mercado_rapido?: number | null; senales_descarte?: string[] };
  banderas?: string[];
};
export type Cert = { titular_actual?: string; titular_coincide_con_demandado?: boolean | null; fecha_expedicion?: string | null;
  anotaciones?: { numero: string; tipo: string; a_favor_de: string; se_cancela_con_remate: string; fundamento: string }[];
  sobreviven?: string[]; riesgo_registral?: number; riesgo_operacion?: number; banderas?: string[]; hallazgos_criticos?: string[];
  ocupacion_probable?: Ocupacion | null };
export type Merc = { valor_mercado?: { min: number; prom: number; max: number }; liquidez?: Mercado; estado_probable?: Estado | null;
  admin_mensual?: number | null; arriendo_referencia?: number | null;
  comparables?: { url: string; precio: number; area_m2: number; precio_m2: number }[]; n_inmuebles_distintos?: number };
export type VerifItem = { id: string; dato: string; valor_analisis: string; estado: "CONFIRMADO" | "DIFERENTE" | "NO_ENCONTRADO";
  valor_correcto: string | null; evidencia: string };

export type Ajustes = { presupuesto_usd: number | null; trm: number | null; postor: string; oferta: number | null;
  admin_mensual: number | null; predial_anual: number | null; remodelacion: number | null; margen_minimo: number;
  ocupacion: Ocupacion | ""; estado: Estado | "" };

export const cop = (n: number | null | undefined) => n == null ? "—" : "$" + Math.round(n).toLocaleString("es-CO");
export const pct = (n: number | null | undefined) => n == null ? "—" : (n * 100).toFixed(1) + "%";

export const PRESUPUESTO_USD_DEFECTO = 70000;
export const PREDIAL_PCT_DEFECTO = 0.005; // 0.5% del avalúo al año [SUPUESTO]
export function presupuestoCop(a: Ajustes) { return a.trm ? (a.presupuesto_usd ?? PRESUPUESTO_USD_DEFECTO) * a.trm : null; }

// Qué se asume cuando un campo queda vacío (se muestra en la pantalla y en el informe).
export function supuestosDeEntrada(a: Ajustes, m: Merc | null, c: Cert | null): string[] {
  const s: string[] = [];
  if (a.presupuesto_usd == null) s.push(`Presupuesto vacío: se usa USD ${PRESUPUESTO_USD_DEFECTO.toLocaleString("es-CO")}.`);
  if (!a.trm) s.push("TRM vacía: no se puede comparar con el presupuesto (depósito y caja de 5 días quedan sin revisar).");
  if (!a.postor?.trim()) s.push("Quién remata vacío: el certificado se analiza para un tercero particular.");
  if (a.oferta == null) s.push("Sin oferta propia: se evalúan la mínima legal, la sugerida del mentor y la máxima por margen.");
  if (a.admin_mensual == null) s.push(m?.admin_mensual ? `Administración vacía: se usa la del estudio de mercado (${cop(m.admin_mensual)}/mes) [SUPUESTO].`
    : "Administración vacía y no encontrada: se usa $0/mes, lo que SUBESTIMA el costo de tenencia [SUPUESTO].");
  if (a.predial_anual == null) s.push(`Predial vacío: se estima ${(PREDIAL_PCT_DEFECTO * 100).toFixed(1)}% del avalúo al año [SUPUESTO].`);
  if (a.remodelacion == null) s.push("Remodelación y deudas previas vacías: se usa $0. Si el inmueble está en mal estado o tiene deudas de administración, el resultado es optimista.");
  if (!a.ocupacion) s.push(c?.ocupacion_probable ? `Ocupación: se usa la que sugiere el expediente (${c.ocupacion_probable.replace("_", " ")}) [SUPUESTO].`
    : "Ocupación desconocida: se asume habitado por el demandado (lo más lento y conservador) [SUPUESTO].");
  if (!a.estado) s.push(m?.estado_probable ? `Estado: se usa el del estudio de mercado (${m.estado_probable}) [SUPUESTO].` : "Estado desconocido: se asume regular [SUPUESTO].");
  return s;
}

// ---------- filtro rápido en código
export function filtroRapido(f: Filtro | null, a: Ajustes, hoy = new Date()) {
  const checks: { ok: boolean | null; texto: string }[] = [];
  const d = f?.datos, avaluo = (d?.inmuebles ?? []).reduce((s, i) => s + (i.avaluo ?? 0), 0);
  const fecha = d?.fecha_remate ? new Date(d.fecha_remate + "T12:00:00") : null;
  const dias = fecha ? Math.round((fecha.getTime() - hoy.getTime()) / 86400000) : null;
  checks.push({ ok: dias == null ? null : dias >= 7, texto: dias == null ? "Fecha del remate: no se pudo leer." :
    dias < 0 ? `La fecha del remate ya pasó (hace ${-dias} días).` : `Faltan ${dias} días para el remate${dias < 7 ? ": poco tiempo para estudiar expediente y certificado." : "."}` });
  checks.push({ ok: f?.filtro?.en_zona ?? null, texto: f?.filtro?.en_zona === false ? `Fuera de la zona (${d?.ciudad ?? "?"}).` : `Zona: ${d?.ciudad ?? "?"}.` });
  const pres = presupuestoCop(a);
  checks.push({ ok: pres ? avaluo * 0.4 <= pres : null, texto: pres ? `Depósito 40%: ${cop(avaluo * 0.4)} contra presupuesto ${cop(pres)}.` : "Escribe la TRM para comparar con el presupuesto." });
  const vm = f?.filtro?.valor_mercado_rapido, minimo = avaluo * 0.7;
  const margen = vm && minimo ? vm / minimo - 1 : null;
  checks.push({ ok: margen == null ? null : margen >= 0.25, texto: margen == null ? "Margen aparente: sin estimación de mercado." :
    `Margen aparente: valor rápido ${cop(vm)} vs. postura mínima ${cop(minimo)} = ${pct(margen)} [SUPUESTO].` });
  const senales = f?.filtro?.senales_descarte ?? [];
  checks.push({ ok: senales.length ? false : true, texto: senales.length ? `Señales de descarte: ${senales.join("; ")}` : "Sin señales obvias de descarte." });
  const duro = checks.slice(0, 3).some(c => c.ok === false);
  const veredicto = duro ? "NO SEGUIR" : checks.some(c => c.ok === false || c.ok === null) ? "SEGUIR CON CUIDADO" : "SEGUIR AL ANÁLISIS COMPLETO";
  return { checks, veredicto };
}

// ---------- lista de datos para el verificador (sin conclusiones)
export function itemsVerificar(f: Filtro | null, certs: (Cert | null)[], certMd: string[], m: Merc | null) {
  const items: { id: string; documento: string; dato: string; valor_analisis: string }[] = [];
  const d = f?.datos ?? {};
  const add = (id: string, documento: string, dato: string, v: unknown) => {
    if (v !== undefined && v !== null && v !== "") items.push({ id, documento, dato, valor_analisis: String(v) });
  };
  add("radicado", "aviso", "Radicado", d.radicado); add("juzgado", "aviso", "Juzgado", d.juzgado);
  add("fecha", "aviso", "Fecha del remate", d.fecha_remate); add("hora", "aviso", "Hora", d.hora);
  add("demandante", "aviso", "Demandante", d.demandante); add("demandado", "aviso", "Demandado", d.demandado);
  add("cuenta", "aviso", "Cuenta de depósitos judiciales", d.cuenta_deposito);
  (d.inmuebles ?? []).forEach((i, k) => {
    add(`matricula_${k}`, "aviso", `Matrícula ${i.nombre ?? k + 1}`, i.matricula);
    add(`avaluo_${k}`, "aviso", `Avalúo ${i.nombre ?? k + 1}`, i.avaluo);
  });
  const c = peorCert(certs);
  if (c) {
    add("titular", "certificado", "Titular actual del inmueble", c.titular_actual);
    add("expedicion", "certificado", "Fecha de expedición del certificado", c.fecha_expedicion);
    (c.sobreviven ?? []).forEach((s, k) => add(`sobrevive_${k}`, "certificado", "Anotación vigente que NO se cancela con el remate", s));
    (c.anotaciones ?? []).filter(a => a.se_cancela_con_remate !== "no").slice(0, 12)
      .forEach(a => add(`anot_${a.numero}`, "certificado", `Anotación ${a.numero}: ${a.tipo} a favor de ${a.a_favor_de}`, `se cancela con el remate: ${a.se_cancela_con_remate}`));
  }
  const citas = new Set<string>();
  for (const md of certMd) for (const s of md.split(/(?<=[.;])\s+/)) if (/\b(art\.|artículo|ley)\s*\d+/i.test(s) && s.length < 400) citas.add(s.trim());
  [...citas].slice(0, 10).forEach((s, k) => add(`norma_${k}`, "biblioteca de normas", "Cita de norma: ¿el texto de la norma dice esto?", s));
  (m?.comparables ?? []).slice(0, 5).forEach((x, k) => add(`comp_${k}`, x.url, "Comparable: precio y área", `${cop(x.precio)} / ${x.area_m2} m²`));
  return items;
}

export function peorCert(certs: (Cert | null)[]): Cert | null {
  const v = certs.filter((c): c is Cert => !!c);
  if (!v.length) return null;
  return v.reduce((a, b) => Math.max(a.riesgo_registral ?? 0, a.riesgo_operacion ?? 0) >= Math.max(b.riesgo_registral ?? 0, b.riesgo_operacion ?? 0) ? a : b);
}

// ---------- cálculo
export function armarCaso(f: Filtro | null, certs: (Cert | null)[], m: Merc | null, a: Ajustes): Caso | null {
  const inm = (f?.datos?.inmuebles ?? []).filter(i => i.avaluo).map(i => ({ nombre: i.nombre ?? i.matricula, avaluo: i.avaluo! }));
  if (!inm.length || !m?.valor_mercado) return null;
  const c = peorCert(certs);
  const vals = certs.filter(Boolean) as Cert[];
  const banderas = new Set<string>([...(f?.banderas ?? []), ...vals.flatMap(x => x.banderas ?? [])]);
  const fr = f?.datos?.fecha_remate;
  if (fr && new Date(fr + "T23:59:00") < new Date()) banderas.add("fecha_vencida");
  return {
    inmuebles: inm, valor_mercado: m.valor_mercado,
    matriz: { ocupacion: (a.ocupacion || c?.ocupacion_probable || "habitado_demandado") as Ocupacion,
      estado: (a.estado || m.estado_probable || "regular") as Estado, mercado: m.liquidez ?? "medio" },
    parametros: { presupuesto_cop: presupuestoCop(a), margen_minimo: a.margen_minimo,
      admin_mensual: a.admin_mensual ?? m.admin_mensual ?? 0,
      predial_anual: a.predial_anual ?? Math.round(inm.reduce((s, i) => s + i.avaluo, 0) * PREDIAL_PCT_DEFECTO),
      remodelacion: a.remodelacion ?? 0 },
    riesgo_registral: vals.length ? Math.max(...vals.map(x => x.riesgo_registral ?? 0)) : null,
    riesgo_operacion: vals.length ? Math.max(...vals.map(x => x.riesgo_operacion ?? 0)) : null,
    banderas: [...banderas], oferta: a.oferta,
  };
}

const SEMAFORO: Record<string, string> = { "NO PARTICIPAR": "🔴", "FALTAN DATOS": "⚪",
  "PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES": "🟡", "APTO PARA OFERTAR (sujeto a revisión del abogado)": "🟢" };

export function informe(args: { f: PasoResultado<Filtro> | null; cA: PasoResultado<Cert> | null; cB: PasoResultado<Cert> | null;
  m: PasoResultado<Merc> | null; v: PasoResultado<{ items: VerifItem[] }> | null; a: Ajustes; usos: Uso[] }) {
  const { f, cA, cB, m, v, a } = args;
  const caso = armarCaso(f?.json ?? null, [cA?.json ?? null, cB?.json ?? null], m?.json ?? null, a);
  const res: Analisis | null = caso ? analizar(caso) : null;
  const items = v?.json?.items ?? [];
  const criticos = items.filter(i => i.estado !== "CONFIRMADO" && /^(titular|fecha|avaluo|sobrevive|expedicion|radicado)/.test(i.id));
  let veredicto = res?.riesgo.veredicto ?? "FALTAN DATOS";
  const condiciones: string[] = [];
  if (criticos.length && veredicto.startsWith("APTO")) {
    veredicto = "PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES";
    condiciones.push("El verificador no pudo confirmar datos que definen el veredicto (ver tabla de verificación).");
  }
  if (!v) condiciones.push("Falta la verificación independiente: el veredicto no puede ser verde sin ella.");
  if (!v && veredicto.startsWith("APTO")) veredicto = "PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES";
  const rA = cA?.json, rB = cB?.json;
  if (rA && rB) {
    const dif = Math.abs((rA.riesgo_registral ?? 0) - (rB.riesgo_registral ?? 0));
    const sA = (rA.sobreviven ?? []).length, sB = (rB.sobreviven ?? []).length;
    if (dif > 15 || sA !== sB) condiciones.push(`Las dos lecturas del certificado no coinciden (riesgo registral ${rA.riesgo_registral} vs ${rB.riesgo_registral}; sobreviven ${sA} vs ${sB}). Se usó la más riesgosa; revísalo con el abogado.`);
  }
  const L: string[] = [];
  const d = f?.json?.datos;
  L.push(`# ${SEMAFORO[veredicto] ?? ""} ${veredicto}`);
  if (res) {
    L.push(`Nivel de riesgo: **${res.riesgo.nivel_riesgo ?? "—"}** (registral ${res.riesgo.riesgo_registral ?? "—"}/100, operación ${res.riesgo.riesgo_operacion ?? "—"}/100).`);
    res.riesgo.motivos_descarte.forEach(x => L.push(`- Motivo de descarte: ${x}`));
  }
  condiciones.forEach(x => L.push(`- Condición: ${x}`));
  if (res && !veredicto.startsWith("NO") && veredicto !== "FALTAN DATOS") {
    const omax = res.ofertas.maxima_por_margen?.oferta;
    const caja = res.ofertas.maxima_por_margen?.cabe_en_presupuesto;
    L.push(omax ? `\n**Oferta máxima por margen:** ${cop(omax)}${caja === false ? " (no cabe en la caja de 5 días: baja la oferta)" : ""}.` :
      `\n**${res.oferta_maxima_nota}**`);
  }
  L.push(`\n## Datos clave\n| | |\n|---|---|\n| Juzgado | ${d?.juzgado ?? "—"} |\n| Radicado | ${d?.radicado ?? "—"} |\n| Fecha y hora | ${d?.fecha_remate ?? "—"} ${d?.hora ?? ""} |\n| Partes | ${d?.demandante ?? "—"} vs. ${d?.demandado ?? "—"} |\n| Expediente | ${d?.enlace_expediente ?? "no está en la publicación: pedirlo por correo"} |`);
  if (res) {
    L.push(`\n## Base y depósito\n| Inmueble | Avalúo | Mínimo 70% | Depósito 40% |\n|---|---|---|---|`);
    res.base_y_deposito.inmuebles.forEach(i => L.push(`| ${i.nombre} | ${cop(i.avaluo)} | ${cop(i.minimo_70)} | ${cop(i.deposito_40)} |`));
    const t = res.base_y_deposito.total;
    L.push(`| **Total** | **${cop(t.avaluo)}** | **${cop(t.minimo_70)}** | **${cop(t.deposito_40)}** |`);
    L.push(`\n## Ofertas evaluadas\nPrecio de venta: ${res.fuente_precio_venta}. Meses hasta vender: ${res.meses_venta}.\n`);
    L.push(`| Oferta | Monto | Inversión antes de venta | Utilidad neta (mín / ideal / máx) | ROI neto ideal | ROI mensual | Caja 5 días | ¿Cabe? |\n|---|---|---|---|---|---|---|---|`);
    const nom: Record<string, string> = { minima_legal: "Mínima legal", sugerida_mentor: "Sugerida del mentor", maxima_por_margen: "Máxima por margen", propuesta: "Tu propuesta" };
    for (const [k, e] of Object.entries(res.ofertas)) {
      const s = e.escenarios;
      L.push(`| ${nom[k] ?? k} | ${cop(e.oferta)} | ${cop(e.inversion_antes_venta)} | ${cop(s.minima?.utilidad_neta)} / ${cop(s.ideal?.utilidad_neta)} / ${cop(s.maxima?.utilidad_neta)} | ${pct(s.ideal?.roi_neto)} | ${pct(s.ideal?.roi_mensual)} | ${cop(e.caja_5_dias)} | ${e.cabe_en_presupuesto == null ? "—" : e.cabe_en_presupuesto ? "Sí" : "No"} |`);
    }
    L.push(`\n**Caja en 5 días hábiles (art. 453 CGP):** precio + 5% de impuesto deben estar en Colombia dentro de los 5 días siguientes a ganar. Si no, se imprueba el remate y se pierde la mitad del depósito.`);
    const c = res.competencia_mentor;
    L.push(`\n## Competencia (orientativo)\nEscenario según la experiencia del mentor, no predice cuántos llegarán: ${c.n_posturas} posturas, techo estimado ${cop(c.techo)}. ${c.nota}`);
    const omax = res.ofertas.maxima_por_margen?.oferta;
    if (omax && c.techo > omax) L.push(`El techo estimado supera tu oferta máxima por margen: probablemente se pierde la subasta sin salirse del margen, y eso es preferible a pagar de más.`);
    L.push(`\n## Supuestos\n- Ocupación: ${res.matriz.ocupacion}; estado: ${res.matriz.estado}; mercado: ${res.matriz.mercado}.`);
    supuestosDeEntrada(a, m?.json ?? null, peorCert([cA?.json ?? null, cB?.json ?? null])).forEach(x => L.push(`- ${x}`));
    Object.values(SUPUESTOS).forEach(s => L.push(`- ${s}`));
    L.push(`- Registro y notaría 3% (incluye protocolización, art. 455 num. 3; colchón sobre ~1.5–2% de registro).`);
    if (a.trm) L.push(`- Presupuesto: USD ${(a.presupuesto_usd ?? PRESUPUESTO_USD_DEFECTO).toLocaleString("es-CO")} × TRM ${a.trm} = ${cop(presupuestoCop(a))}.`);
  } else {
    L.push(`\n_No se pudo calcular: faltan avalúos o el valor de mercado._`);
  }
  if (items.length) {
    const n = (e: string) => items.filter(i => i.estado === e).length;
    L.push(`\n## Verificación independiente\n${n("CONFIRMADO")} confirmados, ${n("DIFERENTE")} diferentes, ${n("NO_ENCONTRADO")} sin encontrar.\n\n| Dato | En el análisis | Estado | Valor correcto | Evidencia |\n|---|---|---|---|---|`);
    items.forEach(i => L.push(`| ${i.dato} | ${esc(i.valor_analisis)} | ${i.estado} | ${esc(i.valor_correcto ?? "")} | ${esc(i.evidencia)} |`));
  }
  L.push(`\n## Pendientes antes de consignar\n- [ ] Revisión del abogado.\n- [ ] Certificado actualizado si el del expediente tiene más de un mes (COP 23,000 en certificados.supernotariado.gov.co).\n- [ ] Visita o llamada al secuestre.\n- [ ] Deudas de administración, predial y servicios.\n- [ ] Consulta del proceso en la Rama Judicial el día antes.`);
  const total = args.usos.reduce((s, u) => s + u.usd, 0);
  L.push(`\n_Costo de API de este caso: USD ${total.toFixed(2)}._`);
  return { markdown: L.join("\n"), veredicto, res };
}
const esc = (s: string) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
