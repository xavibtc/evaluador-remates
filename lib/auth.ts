import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "remates_sesion";

export function tokenFor(password: string) {
  return createHmac("sha256", password).update("evaluador-remates-v1").digest("hex");
}

export function passwordOk(input: string) {
  const real = process.env.APP_PASSWORD;
  if (!real) return false;
  const a = Buffer.from(tokenFor(input)), b = Buffer.from(tokenFor(real));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isLoggedIn() {
  const real = process.env.APP_PASSWORD;
  if (!real) return false;
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return false;
  const a = Buffer.from(c), b = Buffer.from(tokenFor(real));
  return a.length === b.length && timingSafeEqual(a, b);
}
