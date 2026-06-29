"use client";
export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

function RegistroContenido() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [tokenValido, setTokenValido] = useState(false);
  const [verificando, setVerificando] = useState(true);

  useEffect(() => {
    verificarToken();
  }, []);

  async function verificarToken() {
    const token = searchParams.get("token");
    const type = searchParams.get("type");

    if (!token || type !== "invite") {
      setVerificando(false);
      setTokenValido(false);
      return;
    }

    const { error } = await supabase.auth.verifyOtp({
      token_hash: token,
      type: "invite",
    });

    setVerificando(false);
    if (error) {
      setTokenValido(false);
    } else {
      setTokenValido(true);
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

  if (!tokenValido) {
    return (
      <div style={{ maxWidth: 400, margin: "4rem auto" }}>
        <div className="card">
          <h2>Acceso no válido</h2>
          <p style={{ color: "var(--slate)" }}>
            Este link de invitación no es válido o ya fue usado.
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
