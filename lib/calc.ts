// Calculadora de remates judiciales (Colombia). Puerto exacto de remate_calc.py.
// Todos los números del informe salen de aquí, no del modelo de lenguaje.

export type Params = {
  impuesto_remate: number; registro_notaria: number; honorarios: number;
  comision_venta: number; impuesto_ganancia: number; remodelacion: number;
  admin_mensual: number; predial_anual: number; servicios_mensual: number;
  presupuesto_cop: number | null; margen_minimo: number;
};

export const DEFAULTS: Params = {
  impuesto_remate: 0.05,      // Ley 1743/2014 art. 12
  registro_notaria: 0.03,     // registro + beneficencia + protocolización (art. 455 num. 3); colchón
  honorarios: 0,              // el 10% del mentor no aplica
  comision_venta: 0.03,       // [SUPUESTO]
  impuesto_ganancia: 0.15,    // [SUPUESTO] confirmar con contador
  remodelacion: 0, admin_mensual: 0, predial_anual: 0, servicios_mensual: 0,
  presupuesto_cop: null,
  margen_minimo: 0.15,        // [SUPUESTO] lo define Xavier
};

export const SUPUESTOS: Partial<Record<keyof Params, string>> = {
  comision_venta: "Comisión inmobiliaria 3% [SUPUESTO]",
  impuesto_ganancia: "Impuesto sobre la ganancia 15% [SUPUESTO: confirmar con contador]",
  margen_minimo: "ROI neto mínimo 15% [SUPUESTO: lo define Xavier]",
};

export type Ocupacion = "desocupado" | "inquilinos" | "habitado_demandado";
export type Estado = "bueno" | "regular" | "malo";
export type Mercado = "rapido" | "medio" | "lento";

const OCUPACION: Record<Ocupacion, number> = { desocupado: 3, inquilinos: 2, habitado_demandado: 1 };
const ESTADO: Record<Estado, number> = { bueno: 3, regular: 2, malo: 1 };
const MERCADO: Record<Mercado, number> = { rapido: 3, medio: 2, lento: 1 };
const PESOS = { ocupacion: 0.4, estado: 0.25, mercado: 0.35 };

const MESES: Record<Ocupacion, Record<"normal" | "malo", Record<Mercado, number>>> = {
  desocupado: { normal: { rapido: 4, medio: 6, lento: 8 }, malo: { rapido: 5, medio: 8, lento: 10 } },
  inquilinos: { normal: { rapido: 5, medio: 8, lento: 10 }, malo: { rapido: 6, medio: 9, lento: 12 } },
  habitado_demandado: { normal: { rapido: 7, medio: 10, lento: 12 }, malo: { rapido: 8, medio: 11, lento: 13 } },
};

export const DESCARTES: Record<string, string> = {
  fecha_vencida: "La fecha del remate ya pasó y no hay fecha nueva confirmada.",
  titular_no_coincide: "El titular del certificado no es el demandado.",
  gravamen_sobrevive: "Hay una hipoteca o embargo de otro acreedor/proceso que no se cancela con el remate.",
  acreedor_no_citado: "Hay acreedor hipotecario que no consta citado (arts. 448 y 462 CGP).",
  proceso_no_verificable: "No se pudo verificar el estado del proceso antes de consignar.",
  deposito_excede_presupuesto: "El 40% (o el total) no cabe en el presupuesto.",
};

// Python round() redondea al par en empates; replicamos para cifras idénticas.
function pyRound(x: number): number {
  const f = Math.floor(x), d = x - f;
  if (Math.abs(d - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}
export const r = (x: number, step = 1) => pyRound(x / step) * step;
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

export type Inmueble = { nombre?: string; avaluo: number };

export function baseYDeposito(inmuebles: Inmueble[]) {
  const filas = inmuebles.map(i => ({
    nombre: i.nombre ?? "", avaluo: r(i.avaluo), minimo_70: r(i.avaluo * 0.7), deposito_40: r(i.avaluo * 0.4),
  }));
  const total = {
    avaluo: filas.reduce((s, f) => s + f.avaluo, 0),
    minimo_70: filas.reduce((s, f) => s + f.minimo_70, 0),
    deposito_40: filas.reduce((s, f) => s + f.deposito_40, 0),
  };
  return { inmuebles: filas, total };
}

export function puntajeMatriz(o: Ocupacion, e: Estado, m: Mercado) {
  return r4(OCUPACION[o] * PESOS.ocupacion + ESTADO[e] * PESOS.estado + MERCADO[m] * PESOS.mercado);
}
export function pctOferta(p: number) { return p >= 2.5 ? 0.7 : p >= 2 ? 0.66 : p >= 1.5 ? 0.63 : 0.6; }
export function mesesVenta(o: Ocupacion, e: Estado, m: Mercado) { return MESES[o][e === "malo" ? "malo" : "normal"][m]; }
export function ofertaSugeridaMentor(minimo: number, comercial: number, p: number) {
  return r(Math.max(minimo, comercial * pctOferta(p)), 100_000);
}

export function simuladorCompetencia(c9: number, c6: number) {
  if (c9 <= 0 || c6 <= 0) return { n_posturas: 0, techo: 0, posturas: [] as number[], nota: "sin datos" };
  const n = c9 < 50e6 ? 1 : c9 <= 100e6 ? 15 : c9 <= 150e6 ? 8 : c9 <= 200e6 ? 5 : c9 <= 300e6 ? 3 : 2;
  let techo: number;
  if (n === 1) techo = c9;
  else if (c9 <= 100e6) techo = Math.max(c9, Math.min(c6 * 0.7, c9 + Math.max(0, c6 - c9) * 0.4));
  else if (c9 <= 150e6) techo = c9 + Math.max(0, c6 - c9) * 0.55;
  else if (c9 <= 200e6) techo = c9 + Math.max(0, c6 - c9) * 0.4;
  else if (c9 <= 300e6) techo = Math.max(c9, c6 * 0.55);
  else techo = c9 + Math.max(0, c6 - c9) * 0.1;
  const posturas = [r(c9)];
  if (n > 1 && techo > c9) {
    for (let k = 1; k < 15; k++) {
      if (n < k + 1) break;
      const v = r(c9 + (techo - c9) * k / (n - 1), 1000);
      if (v <= posturas[posturas.length - 1]) break;
      posturas.push(v);
    }
  }
  const nota = c9 < 50e6 ? "Menos de $50M: número de posturas sin calibrar."
    : c9 > 300e6 ? "Más de $300M: incremento sin calibrar."
    : "Escenario orientativo según la experiencia del mentor; no predice la asistencia real.";
  return { n_posturas: n, techo: r(techo), posturas, nota };
}

export type Escenario = { precio_venta: number; comision: number; impuesto_ganancia: number;
  inversion_total: number; utilidad_neta: number; roi_neto: number; roi_mensual: number };
export type Resultado = { oferta: number; impuesto_remate: number; registro_notaria: number; honorarios: number;
  remodelacion: number; tenencia: number; inversion_antes_venta: number; escenarios: Record<string, Escenario>;
  caja_5_dias?: number; cabe_en_presupuesto?: boolean };

export function evaluarOferta(oferta: number, ventas: Record<string, number>, meses: number, p: Params): Resultado {
  const imp = oferta * p.impuesto_remate, reg = oferta * p.registro_notaria, hon = oferta * p.honorarios;
  const ten = meses * (p.admin_mensual + p.servicios_mensual) + p.predial_anual * meses / 12;
  const base = oferta + imp + reg + hon + p.remodelacion + ten;
  const escenarios: Record<string, Escenario> = {};
  for (const [nombre, v] of Object.entries(ventas)) {
    const com = v * p.comision_venta, costo = base + com, bruta = v - costo;
    const impG = Math.max(0, bruta) * p.impuesto_ganancia, neta = bruta - impG;
    escenarios[nombre] = { precio_venta: r(v), comision: r(com), impuesto_ganancia: r(impG), inversion_total: r(costo),
      utilidad_neta: r(neta), roi_neto: costo ? r4(neta / costo) : 0, roi_mensual: costo && meses ? r4(neta / costo / meses) : 0 };
  }
  return { oferta: r(oferta), impuesto_remate: r(imp), registro_notaria: r(reg), honorarios: r(hon),
    remodelacion: r(p.remodelacion), tenencia: r(ten), inversion_antes_venta: r(base), escenarios };
}

export function ofertaMaxima(ventasRef: number, meses: number, p: Params, margen: number, minimo: number): number | null {
  const ok = (o: number) => evaluarOferta(o, { ref: ventasRef }, meses, p).escenarios.ref.roi_neto >= margen;
  let lo = minimo, hi = ventasRef;
  if (!ok(lo)) return null;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (ok(mid)) lo = mid; else hi = mid; }
  return Math.floor(lo / 100_000) * 100_000;
}

export type Veredicto = { veredicto: string; nivel_riesgo: string | null; riesgo_registral: number | null;
  riesgo_operacion: number | null; motivos_descarte: string[]; otras_alertas: string[] };

export function veredictoRiesgo(banderas: string[], rr: number | null, ro: number | null): Veredicto {
  const motivos = banderas.filter(b => b in DESCARTES).map(b => DESCARTES[b]);
  const otros = banderas.filter(b => !(b in DESCARTES));
  const vals = [rr, ro].filter((x): x is number => x !== null && x !== undefined);
  const peor = vals.length ? Math.max(...vals) : null;
  let v: string;
  if (motivos.length) v = "NO PARTICIPAR";
  else if (peor === null) v = "FALTAN DATOS";
  else if (peor >= 60) { v = "NO PARTICIPAR"; motivos.push(`Riesgo ${peor}/100: alto.`); }
  else if (peor >= 35) v = "PARTICIPAR SOLO SI SE RESUELVEN LAS CONDICIONES";
  else v = "APTO PARA OFERTAR (sujeto a revisión del abogado)";
  const nivel = peor === null ? null : peor >= 60 ? "alto" : peor >= 35 ? "medio" : "bajo";
  return { veredicto: v, nivel_riesgo: nivel, riesgo_registral: rr ?? null, riesgo_operacion: ro ?? null,
    motivos_descarte: motivos, otras_alertas: otros };
}

export type Caso = {
  inmuebles: Inmueble[];
  valor_mercado: { min: number; prom: number; max: number } | { comercial: number };
  matriz?: { ocupacion?: Ocupacion; estado?: Estado; mercado?: Mercado };
  parametros?: Partial<Params>;
  meses_venta?: number;
  riesgo_registral?: number | null;
  riesgo_operacion?: number | null;
  banderas?: string[];
  oferta?: number | null;
};

export function analizar(caso: Caso) {
  const p: Params = { ...DEFAULTS, ...(caso.parametros ?? {}) };
  const bd = baseYDeposito(caso.inmuebles);
  const minimo = bd.total.minimo_70, deposito = bd.total.deposito_40;
  const v = caso.valor_mercado;
  let ventas: Record<string, number>, comercial: number, fuente: string;
  if ("prom" in v) {
    ventas = { minima: v.min, ideal: v.prom, maxima: v.max }; comercial = v.prom;
    fuente = "valor homologado (ya incluye descuento de negociación)";
  } else {
    comercial = v.comercial; ventas = { minima: comercial * 0.88, ideal: comercial, maxima: comercial * 1.05 };
    fuente = "valor comercial × 0.88 / 1.00 / 1.05 (factores del mentor)";
  }
  const m = caso.matriz ?? {};
  let punt: number | null = null, sug: number | null = null, meses: number;
  if (m.ocupacion && m.estado && m.mercado) {
    punt = puntajeMatriz(m.ocupacion, m.estado, m.mercado);
    meses = caso.meses_venta || mesesVenta(m.ocupacion, m.estado, m.mercado);
    sug = ofertaSugeridaMentor(minimo, comercial, punt);
  } else meses = caso.meses_venta || 10;

  const banderas = [...(caso.banderas ?? [])];
  const pres = p.presupuesto_cop;
  let caja: { presupuesto: number; deposito_40: number; cabe_deposito: boolean } | null = null;
  if (pres) {
    caja = { presupuesto: r(pres), deposito_40: deposito, cabe_deposito: deposito <= pres };
    if (deposito > pres && !banderas.includes("deposito_excede_presupuesto")) banderas.push("deposito_excede_presupuesto");
  }
  const omax = ofertaMaxima(ventas.ideal, meses, p, p.margen_minimo, minimo);
  const ofertas: Record<string, number> = { minima_legal: minimo };
  if (sug) ofertas.sugerida_mentor = sug;
  if (omax) ofertas.maxima_por_margen = omax;
  if (caso.oferta) ofertas.propuesta = Math.trunc(caso.oferta);
  const evals: Record<string, Resultado> = {};
  for (const [k, o] of Object.entries(ofertas)) {
    const e = evaluarOferta(o, ventas, meses, p);
    if (pres) {
      e.caja_5_dias = r(e.oferta + e.impuesto_remate);   // art. 453: precio + 5% en 5 días
      e.cabe_en_presupuesto = e.caja_5_dias + e.registro_notaria <= pres;
    }
    evals[k] = e;
  }
  return {
    base_y_deposito: bd, fuente_precio_venta: fuente, parametros: p,
    matriz: { ...m, puntaje: punt, pct_valor_comercial: punt ? pctOferta(punt) : null },
    meses_venta: meses, ofertas: evals,
    oferta_maxima_nota: omax ? null : "Ni a la postura mínima se alcanza el margen mínimo: NO es rentable con estos datos.",
    competencia_mentor: simuladorCompetencia(minimo, comercial),
    caja, riesgo: veredictoRiesgo(banderas, caso.riesgo_registral ?? null, caso.riesgo_operacion ?? null),
  };
}
export type Analisis = ReturnType<typeof analizar>;
