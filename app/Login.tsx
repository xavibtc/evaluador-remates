"use client";
import { useState } from "react";
export default function Login() {
  const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  async function entrar(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const r = await fetch("/api/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (r.ok) location.reload(); else setErr((await r.json()).error ?? "Error");
  }
  return (
    <main className="login"><img className="logo-login" src="/logo-rx-remates.png" alt="RX Remates" /><p className="sub">Evaluador de remates · acceso privado</p>
      <form onSubmit={entrar}>
        <input type="password" placeholder="Contraseña" value={pw} onChange={e => setPw(e.target.value)} autoFocus />
        <button>Entrar</button>{err && <p className="err">{err}</p>}
      </form></main>);
}
