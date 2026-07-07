"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  async function handleSignIn() {
    setCargando(true);
    setMensaje("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setCargando(false);
    if (error) {
      setMensaje("Email o contraseña incorrectos.");
    } else {
      window.location.href = "/";
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto" }}>
      <div className="card">
        <h2 style={{ marginBottom: "0.25rem" }}>Poker Tracker</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
          Inicia sesión para continuar.
        </p>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
          placeholder="tu@email.com"
          autoComplete="email"
        />
        <label>Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
          autoComplete="current-password"
        />
        <button type="button" onClick={handleSignIn} disabled={cargando} style={{ width: "100%" }}>
          {cargando ? "Entrando..." : "Entrar"}
        </button>
        {mensaje && (
          <p style={{ color: "var(--crimson)", marginTop: "1rem", fontSize: "0.9rem" }}>
            {mensaje}
          </p>
        )}
        <p style={{ marginTop: "1.5rem", textAlign: "center" }}>
          <a href="/recuperar" style={{ color: "var(--slate)", fontSize: "0.9rem" }}>
            ¿Olvidaste tu contraseña?
          </a>
        </p>
        <p style={{ marginTop: "0.5rem", textAlign: "center" }}>
          <a href="/crear-cuenta" style={{ color: "var(--primary)", fontSize: "0.9rem", fontWeight: 600 }}>
            ¿No tienes cuenta? Regístrate gratis
          </a>
        </p>
      </div>
    </div>
  );
}
