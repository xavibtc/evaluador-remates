"use client";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { upload } from "@vercel/blob/client";
import { filtroRapido, informe, itemsVerificar, supuestosDeEntrada, peorCert, PRESUPUESTO_USD_DEFECTO, type Ajustes, type Cert, type Filtro, type Merc, type PasoResultado, type Uso, type VerifItem } from "@/lib/informe";
import { docsPara, faltantes, unirIndice, type Parte, type PiezaParte } from "@/lib/indice";

type Indice = { piezas?: PiezaParte[]; observaciones?: string[] };

async function enParalelo<T, R>(xs: T[], n: number, fn: (x: T) => Promise<R>): Promise<PromiseSettledResult<R>[]> {
  const out: PromiseSettledResult<R>[] = new Array(xs.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, xs.length) }, async () => {
    while (i < xs.length) { const k = i++; try { out[k] = { status: "fulfilled", value: await fn(xs[k]) }; } catch (e) { out[k] = { status: "rejected", reason: e }; } }
  }));
  return out;
}

const AJ: Ajustes = { presupuesto_usd: 70000, trm: null, postor: "Xavier Useche", oferta: null, admin_mensual: null,
  predial_anual: null, remodelacion: null, margen_minimo: 0.15, ocupacion: "", estado: "" };

function Campo(p: { label: string; ayuda: string; importante?: boolean; children: React.ReactNode }) {
  return <label className={p.importante ? "campo importante" : "campo"}><span>{p.label}{p.importante && <em> · llénalo</em>}</span>{p.children}<small>{p.ayuda}</small></label>;
}

export default function Evaluador() {
  const [partes, setPartes] = useState<Parte[]>([]); const [indices, setIndices] = useState<Record<string, Indice | null>>({});
  const [usoIdx, setUsoIdx] = useState<Uso[]>([]);
  const [a, setA] = useState<Ajustes>(AJ);
  const [f, setF] = useState<PasoResultado<Filtro> | null>(null);
  const [cA, setCA] = useState<PasoResultado<Cert> | null>(null); const [cB, setCB] = useState<PasoResultado<Cert> | null>(null);
  const [m, setM] = useState<PasoResultado<Merc> | null>(null); const [v, setV] = useState<PasoResultado<{ items: VerifItem[] }> | null>(null);
  const [estado, setEstado] = useState(""); const [err, setErr] = useState(""); const [ocupado, setOcupado] = useState(false);

  const [cargado, setCargado] = useState(false);
  useEffect(() => {
    const s = localStorage.getItem("ajustes"); if (s) setA({ ...AJ, ...JSON.parse(s) });
    const c = localStorage.getItem("caso");
    if (c) { const k = JSON.parse(c); setPartes(k.partes ?? []); setIndices(k.indices ?? {}); setUsoIdx(k.usoIdx ?? []);
      setF(k.f ?? null); setCA(k.cA ?? null); setCB(k.cB ?? null); setM(k.m ?? null); setV(k.v ?? null); }
    setCargado(true);
  }, []);
  useEffect(() => { localStorage.setItem("ajustes", JSON.stringify(a)); }, [a]);
  const [trmInfo, setTrmInfo] = useState("");
  async function traerTrm() {
    const r = await fetch("/api/trm"); const j = await r.json().catch(() => ({}));
    if (r.ok && j.trm) { setA(x => ({ ...x, trm: j.trm })); setTrmInfo(`TRM oficial ${j.fecha ?? ""}`); }
    else setTrmInfo(j.error ?? "No se pudo traer la TRM; escríbela a mano.");
  }
  useEffect(() => { if (cargado && !a.trm) traerTrm(); }, [cargado]); // eslint-disable-line
  useEffect(() => { if (cargado) localStorage.setItem("caso", JSON.stringify({ partes, indices, usoIdx, f, cA, cB, m, v })); },
    [cargado, partes, indices, usoIdx, f, cA, cB, m, v]);
  const piezas = unirIndice(partes, indices);
  const falt = partes.length ? faltantes(piezas, f?.json?.datos?.fecha_remate) : [];

  function nuevoCaso() {
    if (!confirm("¿Empezar un caso nuevo? Se borra lo que hay en pantalla (descarga antes el informe).")) return;
    setPartes([]); setIndices({}); setUsoIdx([]); setF(null); setCA(null); setCB(null); setM(null); setV(null); setErr("");
  }

  async function subirArchivos(files: FileList | null) {
    if (!files?.length) return;
    setErr(""); setOcupado(true);
    const nuevas: Parte[] = [];
    try {
      for (const file of [...files]) {
        setEstado(`Subiendo ${file.name}…`);
        const b = await upload(`expedientes/${file.name}`, file, { access: "private", handleUploadUrl: "/api/blob",
          multipart: file.size > 8 * 1024 * 1024,
          onUploadProgress: p => setEstado(`Subiendo ${file.name}: ${Math.round(p.percentage)}%`) });
        setEstado(`Preparando ${file.name} (dividiendo en bloques)…`);
        const r = await fetch("/api/expediente", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ pathname: b.pathname, nombre: file.name, contentType: file.type || b.contentType }) });
        const j = await r.json().catch(() => ({ error: `Error ${r.status}` }));
        if (!r.ok) throw new Error(j.error);
        nuevas.push(...j.partes);
        setPartes(prev => [...prev, ...j.partes]);
      }
      let hechas = 0;
      setEstado(`Indexando ${nuevas.length} bloques del expediente…`);
      const res = await enParalelo(nuevas, 3, async p => {
        const r = await paso<Indice>("indexar", { docs: [{ name: `${p.archivo} (págs. ${p.desde}-${p.hasta})`, fileId: p.fileId, tipoArchivo: p.tipoArchivo }] });
        hechas++; setEstado(`Indexando bloques: ${hechas} de ${nuevas.length}…`);
        setIndices(prev => ({ ...prev, [p.id]: r.json })); setUsoIdx(prev => [...prev, r.uso]);
        return r;
      });
      const fallas = res.filter(x => x.status === "rejected").length;
      if (fallas) setErr(`${fallas} bloque(s) no se pudieron indexar. Vuelve a subir ese archivo.`);
    } catch (e) { setErr(String((e as Error).message)); } finally { setOcupado(false); setEstado(""); }
  }

  async function paso<T>(nombre: string, body: object): Promise<PasoResultado<T>> {
    const r = await fetch(`/api/paso/${nombre}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ error: `Respuesta inválida (${r.status}). Puede ser un archivo muy grande o un tiempo agotado.` }));
    if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
    return j;
  }
  const usos = [...usoIdx, ...([f, cA, cB, m, v].filter(Boolean).map(x => x!.uso) as Uso[])];
  const costo = usos.reduce((s, u) => s + u.usd, 0);

  async function correrFiltro() {
    setErr(""); const docs = docsPara("filtro", partes, piezas, 4);
    if (!docs.length) return setErr("No encontré el aviso en lo que subiste. Sube el aviso o el expediente.");
    setOcupado(true); setEstado("Leyendo el aviso y buscando la publicación…");
    try { setF(await paso<Filtro>("filtro", { docs, contexto: { indice: piezas.map(({ parteId, ...z }) => z) } })); setCA(null); setCB(null); setM(null); setV(null); }
    catch (e) { setErr(String((e as Error).message)); } finally { setOcupado(false); setEstado(""); }
  }

  async function correrCompleto() {
    setErr(""); if (!f?.json) return setErr("Primero corre el filtro rápido.");
    const cert = docsPara("certificado", partes, piezas, 3), otros = docsPara("mercado", partes, piezas, 3);
    if (!cert.length) return setErr("No encontré el certificado de tradición: súbelo en el campo de archivos.");
    setOcupado(true);
    const ctx = { ...f.json, postor: a.postor?.trim() || "un particular (tercero)", nota: "Si hay varios certificados, analiza el más reciente y señala qué cambió frente a los anteriores." };
    try {
      setEstado("Analizando el certificado dos veces por separado y haciendo el estudio de mercado (2–5 min)…");
      const [ra, rb, rm] = await Promise.allSettled([
        paso<Cert>("certificado", { docs: cert, contexto: ctx, lectura: "A" }),
        paso<Cert>("certificado", { docs: cert, contexto: ctx, lectura: "B" }),
        paso<Merc>("mercado", { docs: otros, contexto: f.json.datos }),
      ]);
      const A = ra.status === "fulfilled" ? ra.value : null, B = rb.status === "fulfilled" ? rb.value : null, M = rm.status === "fulfilled" ? rm.value : null;
      setCA(A); setCB(B); setM(M);
      const fallas = [ra, rb, rm].filter(x => x.status === "rejected").map(x => String((x as PromiseRejectedResult).reason?.message));
      if (fallas.length) setErr(fallas.join(" | "));
      setEstado("Verificando cada dato contra los documentos…");
      const items = itemsVerificar(f.json, [A?.json ?? null, B?.json ?? null], [A?.markdown ?? "", B?.markdown ?? ""], M?.json ?? null);
      const docsV = docsPara("verificar", partes, piezas, 8);
      setV(await paso<{ items: VerifItem[] }>("verificar", { docs: docsV, items }));
    } catch (e) { setErr(String((e as Error).message)); } finally { setOcupado(false); setEstado(""); }
  }

  const rapido = f ? filtroRapido(f.json, a) : null;
  const inf = f && (cA || cB || m) ? informe({ f, cA, cB, m, v, a, usos }) : null;

  function descargar() {
    if (!inf) return;
    const partes = [inf.markdown, "\n\n---\n# Anexo: aviso\n", f?.markdown, "\n# Anexo: certificado, lectura A\n", cA?.markdown,
      "\n# Anexo: certificado, lectura B\n", cB?.markdown, "\n# Anexo: estudio de mercado\n", m?.markdown, "\n# Anexo: verificación\n", v?.markdown];
    const blob = new Blob([partes.filter(Boolean).join("\n")], { type: "text/markdown" });
    const u = URL.createObjectURL(blob); const el = document.createElement("a");
    el.href = u; el.download = `informe-${f?.json?.datos?.radicado ?? "remate"}.md`; el.click(); URL.revokeObjectURL(u);
  }
  const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(/[^\d.]/g, "")));
  const sup = supuestosDeEntrada(a, m?.json ?? null, peorCert([cA?.json ?? null, cB?.json ?? null]));
  const color = !inf ? "" : inf.veredicto.startsWith("NO") ? "rojo" : inf.veredicto.startsWith("APTO") ? "verde" : inf.veredicto.startsWith("FALTAN") ? "gris" : "amarillo";
  const colorFiltro = !rapido ? "" : rapido.veredicto === "NO SEGUIR" ? "rojo" : rapido.veredicto.startsWith("SEGUIR AL") ? "verde" : "amarillo";
  const pasoN = !partes.length ? 1 : !f ? 2 : !(cA || cB || m) ? 3 : 4;

  return (
    <main>
      <header>
        <div className="marca"><img src="/logo-rx-remates.png" alt="RX Remates" /><p className="sub">Evaluador de remates · Medellín, área metropolitana, Bogotá</p></div>
        <div className="costo"><span>Costo de este caso</span><b>USD {costo.toFixed(2)}</b></div>
        <button className="sec" onClick={async () => { await fetch("/api/login", { method: "DELETE" }); location.reload(); }}>Salir</button>
      </header>

      <ol className="pasos">
        {["Subir documentos", "Filtro rápido", "Análisis completo", "Informe"].map((t, i) =>
          <li key={t} className={pasoN > i + 1 ? "hecho" : pasoN === i + 1 ? "actual" : ""}><b>{i + 1}</b>{t}</li>)}
      </ol>

      {estado && <div className="estado"><span className="spinner" />{estado}</div>}
      {err && <div className="err">⚠️ {err}</div>}

      <section className="tarjeta">
        <h2>1. Documentos del caso</h2>
        <p className="ayuda">Sube el aviso, el certificado de tradición o el expediente completo. Puedes subir varios PDF a la vez, escaneados o no, y agregar más después. Cada PDF se divide en bloques de 40 páginas y se indexa solo (≈ USD 0.30 por bloque).</p>
        <label className="subir">
          <input type="file" multiple disabled={ocupado} accept=".pdf,.txt,image/*" onChange={e => { subirArchivos(e.target.files); e.target.value = ""; }} />
          <span>{partes.length ? "＋ Agregar más archivos" : "Elegir archivos"}</span>
        </label>
        {partes.length > 0 && <p className="ayuda">{new Set(partes.map(p => p.archivo)).size} archivo(s), {partes.reduce((s, p) => s + p.hasta - p.desde + 1, 0)} páginas en {partes.length} bloque(s). <button className="link" onClick={nuevoCaso}>Empezar un caso nuevo</button></p>}
        {piezas.length > 0 && <details open={!f}><summary>Índice del expediente: {piezas.length} documentos encontrados</summary>
          <div className="tabla"><table><thead><tr><th>Tipo</th><th>Archivo</th><th>Páginas</th><th>Fecha</th><th>Qué dice</th></tr></thead><tbody>
            {piezas.map((z, i) => <tr key={i}><td>{z.tipo.replace(/_/g, " ")}</td><td>{z.archivo}</td><td>{z.pagDesde}–{z.pagHasta}</td><td>{z.fecha ?? ""}</td><td>{z.descripcion}. {z.datos}</td></tr>)}
          </tbody></table></div></details>}
        {falt.length > 0 && <div className="alertas"><b>Falta o hay que revisar</b><ul>{falt.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
      </section>

      <section className="tarjeta">
        <h2>Datos para el cálculo <span className="opc">todos opcionales</span></h2>
        <p className="ayuda">Si dejas un campo vacío, se usa el supuesto que dice debajo y aparece marcado en el informe. Entre más llenes, más preciso.</p>
        <div className="grid">
          <Campo importante label="Presupuesto (USD)" ayuda={`Vacío = USD ${PRESUPUESTO_USD_DEFECTO.toLocaleString("es-CO")}.`}>
            <input inputMode="numeric" value={a.presupuesto_usd ?? ""} placeholder={String(PRESUPUESTO_USD_DEFECTO)} onChange={e => setA({ ...a, presupuesto_usd: num(e.target.value) })} /></Campo>
          <Campo label="TRM (pesos por dólar)" ayuda={trmInfo || "Se trae sola de la Superfinanciera; puedes cambiarla. Vacía = no se revisa el presupuesto."}>
            <div className="fila"><input inputMode="decimal" value={a.trm ?? ""} placeholder="p. ej. 3900" onChange={e => setA({ ...a, trm: num(e.target.value) })} />
              <button className="sec" type="button" onClick={traerTrm}>Actualizar</button></div></Campo>
          <Campo importante label="Remodelación y deudas previas (COP)" ayuda="Arreglos y deudas de administración que te toquen. Vacío = $0 (optimista).">
            <input inputMode="numeric" value={a.remodelacion ?? ""} placeholder="—" onChange={e => setA({ ...a, remodelacion: num(e.target.value) })} /></Campo>
          <Campo label="Tu oferta (COP)" ayuda="Opcional: la evalúa junto a la mínima, la del mentor y la máxima por margen.">
            <input inputMode="numeric" value={a.oferta ?? ""} placeholder="—" onChange={e => setA({ ...a, oferta: num(e.target.value) })} /></Campo>
          <Campo importante label="Administración mensual (COP)" ayuda="Vacío = la del estudio de mercado, o $0 si no aparece (optimista).">
            <input inputMode="numeric" value={a.admin_mensual ?? ""} placeholder="—" onChange={e => setA({ ...a, admin_mensual: num(e.target.value) })} /></Campo>
          <Campo label="Predial anual (COP)" ayuda="Vacío = 0.5% del avalúo al año (estimado).">
            <input inputMode="numeric" value={a.predial_anual ?? ""} placeholder="—" onChange={e => setA({ ...a, predial_anual: num(e.target.value) })} /></Campo>
          <Campo importante label="Quién remata" ayuda="Nombre del postor para el análisis del certificado. Vacío = un particular.">
            <input value={a.postor} onChange={e => setA({ ...a, postor: e.target.value })} /></Campo>
          <Campo label="Ganancia mínima (ROI neto %)" ayuda="Por debajo de esto no se recomienda ofertar. Vacío = 15%.">
            <input inputMode="decimal" value={Math.round(a.margen_minimo * 1000) / 10} onChange={e => setA({ ...a, margen_minimo: (num(e.target.value) ?? 15) / 100 })} /></Campo>
          <Campo label="Ocupación" ayuda="Cambia los meses hasta vender. Vacío = lo que diga el expediente, o habitado (lo más conservador).">
            <select value={a.ocupacion} onChange={e => setA({ ...a, ocupacion: e.target.value as Ajustes["ocupacion"] })}>
              <option value="">Según el expediente</option><option value="desocupado">Desocupado</option><option value="inquilinos">Con inquilinos</option><option value="habitado_demandado">Habitado por el demandado</option></select></Campo>
          <Campo label="Estado del inmueble" ayuda="Vacío = lo que diga el estudio de mercado, o regular.">
            <select value={a.estado} onChange={e => setA({ ...a, estado: e.target.value as Ajustes["estado"] })}>
              <option value="">Según el análisis</option><option value="bueno">Bueno</option><option value="regular">Regular</option><option value="malo">Malo</option></select></Campo>
        </div>
      </section>

      <section className="acciones">
        <div><button disabled={ocupado || !partes.length} onClick={correrFiltro}>2. Filtro rápido</button><small>1–2 min · ≈ USD 0.50–1.50 · ¿vale la pena seguir?</small></div>
        <div><button disabled={ocupado || !f} onClick={correrCompleto}>3. Análisis completo</button><small>3–6 min · ≈ USD 5–15 · certificado ×2, mercado y verificador</small></div>
      </section>

      {rapido && <section className={`tarjeta borde-${colorFiltro}`}>
        <h2>Filtro rápido: <span className={`chip ${colorFiltro}`}>{rapido.veredicto}</span></h2>
        <ul className="checks">{rapido.checks.map((c, i) => <li key={i}><span>{c.ok === true ? "✅" : c.ok === false ? "❌" : "❓"}</span>{c.texto}</li>)}</ul>
      </section>}

      {inf && <section className={`tarjeta veredicto ${color}`}>
        <div className="semaforo"><i className="r" /><i className="a" /><i className="v" /></div>
        <div><small>Veredicto</small><h2>{inf.veredicto}</h2>
          {inf.res?.riesgo.nivel_riesgo && <p>Riesgo {inf.res.riesgo.nivel_riesgo} · registral {inf.res.riesgo.riesgo_registral}/100 · operación {inf.res.riesgo.riesgo_operacion}/100</p>}
          {inf.res?.ofertas.maxima_por_margen && <p>Oferta máxima por margen: <b>${inf.res.ofertas.maxima_por_margen.oferta.toLocaleString("es-CO")}</b></p>}</div>
        <div className="botones"><button className="sec" onClick={descargar}>Descargar (.md)</button><button className="sec" onClick={() => window.print()}>Imprimir / PDF</button></div>
      </section>}
      {inf && sup.length > 0 && <section className="tarjeta supuestos"><b>Supuestos usados por campos vacíos</b><ul>{sup.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
      {inf && <article className="tarjeta informe"><ReactMarkdown remarkPlugins={[remarkGfm]}>{inf.markdown.split("\n").slice(1).join("\n")}</ReactMarkdown></article>}

      {[["Aviso organizado", f], ["Certificado, lectura A", cA], ["Certificado, lectura B", cB], ["Estudio de mercado", m], ["Verificación", v]].map(([t, r]) => r ? (
        <details key={t as string} className="tarjeta"><summary>{t as string} <small>USD {(r as PasoResultado<unknown>).uso.usd.toFixed(2)}</small></summary>
          <div className="informe"><ReactMarkdown remarkPlugins={[remarkGfm]}>{(r as PasoResultado<unknown>).markdown}</ReactMarkdown></div></details>) : null)}

      <details className="tarjeta"><summary>¿Cómo funciona y qué no hace?</summary><div className="ayuda">
        <p>Un indexador lee el expediente y ubica cada documento. El filtro rápido revisa fecha, zona, presupuesto y margen aparente. El análisis completo lee el certificado dos veces por separado, hace un estudio de mercado con comparables citados, calcula la oferta en código (no la inventa la IA) y un verificador independiente comprueba cada dato contra la página del expediente.</p>
        <p>No consulta todavía la Consulta de Procesos de la Rama Judicial, no envía correos, no mueve dinero y no reemplaza al abogado. El caso queda guardado solo en este navegador.</p></div></details>
      <footer>Herramienta de apoyo. Todo veredicto queda sujeto a revisión de un abogado antes de consignar el 40%.</footer>
    </main>);
}
