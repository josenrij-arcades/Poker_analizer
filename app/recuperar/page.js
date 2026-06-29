"use client";
export const dynamic = "force-dynamic";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

function RecuperarContenido() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");
  const type = searchParams.get("type");
  const esReset = token && type === "recovery";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [cargando, setCargando] = useState(false);

  async function handleEnviarLink() {
    if (!email.trim()) {
      setMensaje("Ingresa tu email.");
      return;
    }
    setCargando(true);
    setMensaje("");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: "https://poker-analizer.vercel.app/recuperar",
    });
    setCargando(false);
    if (error) {
      setMensaje(`Error: ${error.message}`);
    } else {
      setEnviado(true);
    }
  }

  async function handleNuevaContrasena() {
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

    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: "recovery",
    });

    if (error) {
      setCargando(false);
      setMensaje("El link expiró o ya fue usado. Solicita uno nuevo.");
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({ password });
    setCargando(false);
    if (updateError) {
      setMensaje(`Error: ${updateError.message}`);
    } else {
      setMensaje("Contraseña actualizada. Redirigiendo...");
      setTimeout(() => router.push("/"), 1500);
    }
  }

  if (esReset) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <h2 style={{ marginBottom: "0.25rem" }}>Nueva contraseña</h2>
          <p style={{ color: "var(--slate)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
            Elige una contraseña nueva para tu cuenta.
          </p>
          <label>Nueva contraseña</label>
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
            onKeyDown={(e) => e.key === "Enter" && handleNuevaContrasena()}
            placeholder="Repite tu contraseña"
            autoComplete="new-password"
          />
          <button type="button" onClick={handleNuevaContrasena} disabled={cargando} style={{ width: "100%" }}>
            {cargando ? "Guardando..." : "Guardar nueva contraseña"}
          </button>
          {mensaje && (
            <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: mensaje.includes("actualizada") ? "var(--slate)" : "var(--crimson)" }}>
              {mensaje}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (enviado) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <h2>Revisa tu correo</h2>
          <p style={{ color: "var(--slate)" }}>
            Te mandamos un link para restablecer tu contraseña. Revisa tu bandeja de entrada (y spam por si acaso).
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
        <h2 style={{ marginBottom: "0.25rem" }}>¿Olvidaste tu contraseña?</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
          Ingresa tu email y te mandamos un link para crear una nueva contraseña.
        </p>
        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleEnviarLink()}
          placeholder="tu@email.com"
          autoComplete="email"
        />
        <button type="button" onClick={handleEnviarLink} disabled={cargando} style={{ width: "100%" }}>
          {cargando ? "Enviando..." : "Enviar link de recuperación"}
        </button>
        {mensaje && (
          <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "var(--crimson)" }}>
            {mensaje}
          </p>
        )}
        <p style={{ marginTop: "1.5rem", textAlign: "center" }}>
          <a href="/login" style={{ color: "var(--slate)", fontSize: "0.9rem" }}>
            Volver al login
          </a>
        </p>
      </div>
    </div>
  );
}

export default function RecuperarPage() {
  return (
    <Suspense fallback={<div className="card">Cargando...</div>}>
      <RecuperarContenido />
    </Suspense>
  );
}
