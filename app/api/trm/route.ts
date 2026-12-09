import { NextResponse } from "next/server";
import { isLoggedIn } from "@/lib/auth";

// TRM oficial (Superintendencia Financiera) desde datos.gov.co.
export async function GET() {
  if (!(await isLoggedIn())) return NextResponse.json({ error: "Sesión vencida." }, { status: 401 });
  try {
    const r = await fetch("https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1",
      { next: { revalidate: 3600 } });
    const [x] = (await r.json()) as { valor?: string; vigenciadesde?: string }[];
    const valor = Number(x?.valor);
    if (!valor) throw new Error("sin dato");
    return NextResponse.json({ trm: Math.round(valor * 100) / 100, fecha: x.vigenciadesde?.slice(0, 10) ?? null });
  } catch {
    return NextResponse.json({ error: "No se pudo traer la TRM; escríbela a mano." }, { status: 502 });
  }
}
