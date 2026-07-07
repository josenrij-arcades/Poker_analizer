"use client";
export const dynamic = "force-dynamic";

import { useState } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function CrearCuentaPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function handleSignUp() {
    if (!email.trim()) {
      setMensaje("Ingresa tu email.");
      return;
    }
    if (!password || password.length < 6) {
      setMensaje("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);
    setMensaje("");

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: "https://poker-analizer.vercel.app/confirmado",
      },
    });

    setCargando(false);
    if (error) {
      if (error.message.includes("already registered")) {
        setMensaje("Ese email ya tiene una cuenta. Intenta iniciar sesión.");
      } else {
        setMensaje(`Error: ${error.message}`);
      }
      return;
    }
    setEnviado(true);
  }

  if (enviado) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <h2>Revisa tu correo 📬</h2>
          <p style={{ color: "var(--muted)" }}>
            Te mandamos un link de confirmación a <strong>{email}</strong>.
            Da click en él para activar tu cuenta (revisa spam por si acaso).
          </p>
          <a href="/login">
            <button type="button" style={{ width: "100%", marginTop: "1rem" }}>
              Volver al inicio
            </button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto" }}>
      <div className="card">
        <h2 style={{ marginBottom: "0.25rem" }}>Crear cuenta</h2>
        <p style={{ color: "var(--muted)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
          Regístrate gratis. Te mandaremos un correo para confirmar tu cuenta.
        </p>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@email.com"
          autoComplete="email"
        />
        <label>Contraseña</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 6 caracteres"
          autoComplete="new-password"
        />
        <label>Confirmar contraseña</label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSignUp()}
          placeholder="Repite tu contraseña"
          autoComplete="new-password"
        />
        <button type="button" onClick={handleSignUp} disabled={cargando} style={{ width: "100%" }}>
          {cargando ? "Creando..." : "Crear cuenta"}
        </button>
        {mensaje && (
          <p style={{ color: "var(--danger)", marginTop: "1rem", fontSize: "0.9rem" }}>{mensaje}</p>
        )}
        <p style={{ marginTop: "1.5rem", textAlign: "center" }}>
          <a href="/login" style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            ¿Ya tienes cuenta? Inicia sesión
          </a>
        </p>
      </div>
    </div>
  );
}
