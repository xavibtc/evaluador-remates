import { NextResponse } from "next/server";
import { isLoggedIn } from "@/lib/auth";
import { preparar } from "@/lib/expediente";

export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await isLoggedIn())) return NextResponse.json({ error: "Sesión vencida. Vuelve a entrar." }, { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "Falta conectar el almacenamiento Blob en Vercel." }, { status: 500 });
  const blob = (await req.json()) as { pathname: string; nombre: string; contentType: string };
  try {
    return NextResponse.json({ partes: await preparar(blob) });
  } catch (e) {
    return NextResponse.json({ error: `No se pudo preparar ${blob.nombre}: ${(e as Error).message}` }, { status: 502 });
  }
}
