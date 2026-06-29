export const dynamic = "force-dynamic";
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function handleSignUp() {
    setCargando(true);
    setMensaje("");
    const { error } = await supabase.auth.signUp({ email, password });
    setCargando(false);
    setMensaje(error ? `Error: ${error.message}` : "Cuenta creada. Revisa tu correo si pide confirmación, luego inicia sesión.");
  }

  async function handleSignIn() {
    setCargando(true);
    setMensaje("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setCargando(false);
    if (error) {
      setMensaje(`Error: ${error.message}`);
    } else {
      window.location.href = "/profile";
    }
  }

  return (
    <div className="card" style={{ maxWidth: 400, margin: "2rem auto" }}>
      <h2>Iniciar sesión / Crear cuenta</h2>
      <div>
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Contraseña</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="button" onClick={handleSignIn} disabled={cargando}>Entrar</button>
          <button type="button" onClick={handleSignUp} disabled={cargando} style={{ background: "#666" }}>Crear cuenta</button>
        </div>
      </div>
      {mensaje && <p style={{ marginTop: "1rem" }}>{mensaje}</p>}
    </div>
  );
}
