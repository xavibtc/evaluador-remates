import { NextResponse } from "next/server";
import { isLoggedIn } from "@/lib/auth";
import { docBlocks, ejecutar, extraerJson, type Doc } from "@/lib/claude";
import { SISTEMA } from "@/lib/pasos";

export const maxDuration = 300;
export const runtime = "nodejs";

type Body = { docs?: Doc[]; contexto?: unknown; lectura?: "A" | "B"; items?: unknown[] };

export async function POST(req: Request, ctx: { params: Promise<{ paso: string }> }) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: "Sesión vencida. Vuelve a entrar." }, { status: 401 });
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: "Falta ANTHROPIC_API_KEY en Vercel." }, { status: 500 });
  const { paso } = await ctx.params;
  const body = (await req.json()) as Body;
  const docs = body.docs ?? [];
  const contexto = body.contexto ? `\n\nDatos ya extraídos del caso (JSON):\n${JSON.stringify(body.contexto, null, 1)}` : "";
  const hoy = new Date().toISOString().slice(0, 10);
  try {
    let r;
    switch (paso) {
      case "indexar":
        r = await ejecutar({ system: SISTEMA.indexar(), effort: "low", maxTokens: 8000, content: [
          ...docBlocks(docs, false), { type: "text", text: "Indexa este bloque del expediente." }] });
        break;
      case "filtro":
        if (!docs.length) return NextResponse.json({ error: "Sube el aviso o el expediente." }, { status: 400 });
        r = await ejecutar({ system: SISTEMA.filtro(), buscar: 5, content: [
          ...docBlocks(docs), { type: "text", text: `Fecha de hoy: ${hoy}. Organiza este aviso y aplica el filtro rápido.${contexto}` }] });
        break;
      case "certificado":
        if (!docs.length) return NextResponse.json({ error: "Sube el certificado de tradición." }, { status: 400 });
        r = await ejecutar({ system: SISTEMA.certificado(body.lectura ?? "A"), effort: "high", content: [
          ...docBlocks(docs), { type: "text", text: `Fecha de hoy: ${hoy}. Analiza el certificado según el encargo.${contexto}` }] });
        break;
      case "mercado":
        r = await ejecutar({ system: SISTEMA.mercado(), buscar: 10, content: [
          ...docBlocks(docs), { type: "text", text: `Fecha de hoy: ${hoy}. Haz el estudio de mercado del inmueble.${contexto}` }] });
        break;
      case "verificar":
        r = await ejecutar({ system: SISTEMA.verificar(), leerWeb: 6, effort: "high", content: [
          ...docBlocks(docs), { type: "text", text: `Datos a verificar (JSON):\n${JSON.stringify(body.items ?? [], null, 1)}` }] });
        break;
      default:
        return NextResponse.json({ error: "Paso desconocido." }, { status: 404 });
    }
    const { json, markdown } = extraerJson(r.texto);
    return NextResponse.json({ markdown, json, uso: r.uso });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `Error en el paso ${paso}: ${msg}` }, { status: 502 });
  }
}
