"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

export default function ConfirmadoPage() {
  const router = useRouter();
  const [estado, setEstado] = useState("verificando");

  useEffect(() => {
    verificar();
  }, []);

  async function verificar() {
    // Supabase procesa el token del hash automaticamente al cargar
    await new Promise((r) => setTimeout(r, 1000));
    const { data } = await supabase.auth.getSession();
    if (data?.session) {
      setEstado("ok");
      setTimeout(() => router.push("/onboarding"), 1200);
    } else {
      setEstado("error");
    }
  }

  return (
    <div style={{ maxWidth: 400, margin: "4rem auto" }}>
      <div className="card">
        {estado === "verificando" && (
          <p style={{ color: "var(--muted)" }}>Confirmando tu cuenta...</p>
        )}
        {estado === "ok" && (
          <>
            <h2>✓ Cuenta confirmada</h2>
            <p style={{ color: "var(--muted)" }}>Llevándote a configurar tu perfil...</p>
          </>
        )}
        {estado === "error" && (
          <>
            <h2>Link no válido</h2>
            <p style={{ color: "var(--muted)" }}>
              El link expiró o ya fue usado. Intenta iniciar sesión, o crea tu cuenta de nuevo.
            </p>
            <a href="/login">
              <button type="button" style={{ width: "100%", marginTop: "1rem" }}>
                Ir al login
              </button>
            </a>
          </>
        )}
      </div>
    </div>
  );
}
