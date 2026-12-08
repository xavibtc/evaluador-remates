"use client";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { filtroRapido, informe, itemsVerificar, type Ajustes, type Cert, type Filtro, type Merc, type PasoResultado, type Uso, type VerifItem } from "@/lib/informe";

type Doc = { name: string; mediaType: string; data: string };
const LIMITE = 4_000_000; // Vercel acepta ~4.5 MB por petición

async function leer(files: FileList | null): Promise<Doc[]> {
  if (!files) return [];
  return Promise.all([...files].map(f => new Promise<Doc>((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok({ name: f.name, mediaType: f.type || "text/plain", data: String(r.result).split(",")[1] ?? "" });
    r.onerror = mal; r.readAsDataURL(f);
  })));
}
const peso = (d: Doc[]) => d.reduce((s, x) => s + x.data.length, 0);

const AJ: Ajustes = { presupuesto_usd: 70000, trm: null, postor: "Xavier Useche", oferta: null, admin_mensual: null,
  predial_anual: null, remodelacion: null, margen_minimo: 0.15, ocupacion: "", estado: "" };

export default function Evaluador() {
  const [aviso, setAviso] = useState<Doc[]>([]); const [cert, setCert] = useState<Doc[]>([]); const [otros, setOtros] = useState<Doc[]>([]);
  const [a, setA] = useState<Ajustes>(AJ);
  const [f, setF] = useState<PasoResultado<Filtro> | null>(null);
  const [cA, setCA] = useState<PasoResultado<Cert> | null>(null); const [cB, setCB] = useState<PasoResultado<Cert> | null>(null);
  const [m, setM] = useState<PasoResultado<Merc> | null>(null); const [v, setV] = useState<PasoResultado<{ items: VerifItem[] }> | null>(null);
  const [estado, setEstado] = useState(""); const [err, setErr] = useState(""); const [ocupado, setOcupado] = useState(false);

  useEffect(() => { const s = localStorage.getItem("ajustes"); if (s) setA({ ...AJ, ...JSON.parse(s) }); }, []);
  useEffect(() => { localStorage.setItem("ajustes", JSON.stringify(a)); }, [a]);

  async function paso<T>(nombre: string, body: object): Promise<PasoResultado<T>> {
    const r = await fetch(`/api/paso/${nombre}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ error: `Respuesta inválida (${r.status}). Puede ser un archivo muy grande o un tiempo agotado.` }));
    if (!r.ok) throw new Error(j.error ?? `Error ${r.status}`);
    return j;
  }
  const usos = [f, cA, cB, m, v].filter(Boolean).map(x => x!.uso) as Uso[];
  const costo = usos.reduce((s, u) => s + u.usd, 0);

  async function correrFiltro() {
    setErr(""); if (!aviso.length) return setErr("Sube el aviso de remate.");
    if (peso(aviso) > LIMITE) return setErr("El aviso pesa demasiado (máx. ~3 MB). Comprime el PDF.");
    setOcupado(true); setEstado("Leyendo el aviso y buscando la publicación…");
    try { setF(await paso<Filtro>("filtro", { docs: aviso })); setCA(null); setCB(null); setM(null); setV(null); }
    catch (e) { setErr(String((e as Error).message)); } finally { setOcupado(false); setEstado(""); }
  }

  async function correrCompleto() {
    setErr(""); if (!f?.json) return setErr("Primero corre el filtro rápido.");
    if (!cert.length) return setErr("Sube el certificado de tradición.");
    if (peso(cert) > LIMITE || peso(otros) > LIMITE) return setErr("Algún archivo pesa demasiado (máx. ~3 MB por grupo).");
    setOcupado(true);
    const ctx = { ...f.json, postor: a.postor };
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
      const docsV = [...aviso, ...cert, ...otros];
      if (peso(docsV) > LIMITE) setErr("Los documentos juntos pesan demasiado para verificar en una sola petición: el informe saldrá sin verificación.");
      else setV(await paso<{ items: VerifItem[] }>("verificar", { docs: docsV, items }));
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

      <section className="grid">
        <label>1. Aviso de remate (PDF, imagen o texto)<input type="file" multiple accept=".pdf,.txt,image/*" onChange={async e => setAviso(await leer(e.target.files))} /></label>
        <label>2. Certificado de tradición<input type="file" multiple accept=".pdf,image/*" onChange={async e => setCert(await leer(e.target.files))} /></label>
        <label>3. Avalúo u otras piezas del expediente (opcional)<input type="file" multiple accept=".pdf,image/*,.txt" onChange={async e => setOtros(await leer(e.target.files))} /></label>
      </section>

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
        <button disabled={ocupado} onClick={correrFiltro}>Filtro rápido (≈ USD 0.50–1.50)</button>
        <button disabled={ocupado || !f} onClick={correrCompleto}>Análisis completo con verificación (≈ USD 4–10)</button>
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
