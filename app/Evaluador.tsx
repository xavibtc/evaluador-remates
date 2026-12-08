"use client";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { upload } from "@vercel/blob/client";
import { filtroRapido, informe, itemsVerificar, type Ajustes, type Cert, type Filtro, type Merc, type PasoResultado, type Uso, type VerifItem } from "@/lib/informe";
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
    const ctx = { ...f.json, postor: a.postor, nota: "Si hay varios certificados, analiza el más reciente y señala qué cambió frente a los anteriores." };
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

  return (
    <main>
      <header><h1>Evaluador de remates</h1><span>Costo de este caso: USD {costo.toFixed(2)}</span>
        <button className="link" onClick={async () => { await fetch("/api/login", { method: "DELETE" }); location.reload(); }}>Salir</button></header>

      <section>
        <label>Aviso, certificado o expediente completo (puedes subir varios PDF; se dividen solos)
          <input type="file" multiple disabled={ocupado} accept=".pdf,.txt,image/*" onChange={e => { subirArchivos(e.target.files); e.target.value = ""; }} /></label>
        {partes.length > 0 && <p>{partes.length} bloque(s) de {new Set(partes.map(p => p.archivo)).size} archivo(s) subidos. <button className="link" onClick={nuevoCaso}>Nuevo caso</button></p>}
      </section>
      {piezas.length > 0 && <details open={!f}><summary>Índice del expediente ({piezas.length} piezas)</summary>
        <table><thead><tr><th>Tipo</th><th>Archivo</th><th>Páginas</th><th>Fecha</th><th>Datos</th></tr></thead><tbody>
          {piezas.map((z, i) => <tr key={i}><td>{z.tipo.replace(/_/g, " ")}</td><td>{z.archivo}</td><td>{z.pagDesde}–{z.pagHasta}</td><td>{z.fecha ?? ""}</td><td>{z.descripcion}. {z.datos}</td></tr>)}
        </tbody></table>
        {falt.length > 0 && <><b>Faltantes o alertas</b><ul>{falt.map((x, i) => <li key={i}>⚠️ {x}</li>)}</ul></>}
      </details>}

      <details><summary>Ajustes</summary><section className="grid">
        <label>Presupuesto (USD)<input value={a.presupuesto_usd} onChange={e => setA({ ...a, presupuesto_usd: num(e.target.value) ?? 0 })} /></label>
        <label>TRM de hoy (COP por USD)<input value={a.trm ?? ""} onChange={e => setA({ ...a, trm: num(e.target.value) })} placeholder="p. ej. 3900" /></label>
        <label>Quién remata (nombre del postor)<input value={a.postor} onChange={e => setA({ ...a, postor: e.target.value })} /></label>
        <label>Oferta que tienes en mente (COP)<input value={a.oferta ?? ""} onChange={e => setA({ ...a, oferta: num(e.target.value) })} /></label>
        <label>Administración mensual (COP)<input value={a.admin_mensual ?? ""} onChange={e => setA({ ...a, admin_mensual: num(e.target.value) })} /></label>
        <label>Predial anual (COP)<input value={a.predial_anual ?? ""} onChange={e => setA({ ...a, predial_anual: num(e.target.value) })} /></label>
        <label>Remodelación y deudas previas (COP)<input value={a.remodelacion ?? ""} onChange={e => setA({ ...a, remodelacion: num(e.target.value) })} /></label>
        <label>ROI neto mínimo (%)<input value={a.margen_minimo * 100} onChange={e => setA({ ...a, margen_minimo: (num(e.target.value) ?? 15) / 100 })} /></label>
        <label>Ocupación<select value={a.ocupacion} onChange={e => setA({ ...a, ocupacion: e.target.value as Ajustes["ocupacion"] })}>
          <option value="">Según el análisis</option><option value="desocupado">Desocupado</option><option value="inquilinos">Inquilinos</option><option value="habitado_demandado">Habitado por el demandado</option></select></label>
        <label>Estado<select value={a.estado} onChange={e => setA({ ...a, estado: e.target.value as Ajustes["estado"] })}>
          <option value="">Según el análisis</option><option value="bueno">Bueno</option><option value="regular">Regular</option><option value="malo">Malo</option></select></label>
      </section></details>

      <div className="acciones">
        <button disabled={ocupado || !partes.length} onClick={correrFiltro}>Filtro rápido (≈ USD 0.50–1.50)</button>
        <button disabled={ocupado || !f} onClick={correrCompleto}>Análisis completo con verificación (≈ USD 5–15)</button>
        {inf && <button onClick={descargar}>Descargar informe</button>}
      </div>
      {estado && <p className="estado">⏳ {estado}</p>}
      {err && <p className="err">{err}</p>}

      {inf && <article className="informe"><ReactMarkdown remarkPlugins={[remarkGfm]}>{inf.markdown}</ReactMarkdown></article>}

      {rapido && <article><h2>Filtro rápido: {rapido.veredicto}</h2>
        <ul>{rapido.checks.map((c, i) => <li key={i}>{c.ok === true ? "✅" : c.ok === false ? "❌" : "❓"} {c.texto}</li>)}</ul></article>}

      {[["Aviso organizado", f], ["Certificado, lectura A", cA], ["Certificado, lectura B", cB], ["Estudio de mercado", m], ["Verificación", v]].map(([t, r]) => r ? (
        <details key={t as string}><summary>{t as string}</summary>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{(r as PasoResultado<unknown>).markdown}</ReactMarkdown></details>) : null)}
      <footer>Herramienta de apoyo. No reemplaza al abogado. Ningún correo se envía y ningún dinero se mueve desde aquí.</footer>
    </main>);
}
