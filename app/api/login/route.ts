import { NextResponse } from "next/server";
import { COOKIE, passwordOk, tokenFor } from "@/lib/auth";

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({ password: "" }));
  if (!process.env.APP_PASSWORD) return NextResponse.json({ error: "Falta APP_PASSWORD en Vercel." }, { status: 500 });
  if (!passwordOk(String(password ?? ""))) return NextResponse.json({ error: "Contraseña incorrecta." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, tokenFor(process.env.APP_PASSWORD), {
    httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
