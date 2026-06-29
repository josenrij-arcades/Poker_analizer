"use client";
export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

function RegistroContenido() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [listo, setListo] = useState(false);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    verificarSesion();
  }, []);

  async function verificarSesion() {
    // Supabase maneja el token del hash automaticamente
    // Solo verificamos si hay una sesion activa despues de que Supabase procese el hash
    await new Promise((r) => setTimeout(r, 800));
    const { data } = await supabase.auth.getSession();
    setVerificando(false);
    if (data?.session) {
      setListo(true);
    }
  }

  async function handleRegistro() {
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

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setCargando(false);
      setMensaje(`Error: ${error.message}`);
      return;
    }

    setMensaje("Cuenta creada. Configurando tu perfil...");
    setTimeout(() => router.push("/onboarding"), 1200);
  }

  if (verificando) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <p style={{ color: "var(--slate)" }}>Verificando invitación...</p>
        </div>
      </div>
    );
  }

  if (!listo) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <h2>Link no válido</h2>
          <p style={{ color: "var(--slate)" }}>
            Este link de invitación no es válido o ya fue usado. Solicita una nueva invitación.
          </p>
          <a href="/login">
            <button type="button" style={{ width: "100%", marginTop: "1rem" }}>
              Ir al inicio
            </button>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto" }}>
      <div className="card">
        <h2 style={{ marginBottom: "0.25rem" }}>Bienvenido a Poker Tracker</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
          Elige una contraseña para tu cuenta. Luego te pediremos algunos datos de tu juego.
        </p>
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
          onKeyDown={(e) => e.key === "Enter" && handleRegistro()}
          placeholder="Repite tu contraseña"
          autoComplete="new-password"
        />
        <button type="button" onClick={handleRegistro} disabled={cargando} style={{ width: "100%" }}>
          {cargando ? "Creando cuenta..." : "Crear cuenta y continuar →"}
        </button>
        {mensaje && (
          <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "var(--slate)" }}>
            {mensaje}
          </p>
        )}
      </div>
    </div>
  );
}

export default function RegistroPage() {
  return (
    <Suspense fallback={<div className="card">Cargando...</div>}>
      <RegistroContenido />
    </Suspense>
  );
}
