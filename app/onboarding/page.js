"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabaseClient";

export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [mensaje, setMensaje] = useState("");

  const [username, setUsername] = useState("");
  const [bankroll, setBankroll] = useState("");
  const [moneda, setMoneda] = useState("USD");
  const [stakesPlayed, setStakesPlayed] = useState("");
  const [formatPrincipal, setFormatPrincipal] = useState("");
  const [nivelExperiencia, setNivelExperiencia] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data?.user) {
        router.push("/login");
      } else {
        setUser(data.user);
      }
    });
  }, []);

  async function guardarPerfil() {
    if (!username.trim()) {
      setMensaje("El nombre de usuario es obligatorio.");
      return;
    }

    setMensaje("");

    const stakesArray = stakesPlayed.split(",").map((s) => s.trim()).filter(Boolean);

    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      username: username.trim(),
      bankroll: bankroll === "" ? 0 : Number(bankroll),
      moneda,
      stakes_played: stakesArray,
      format_principal: formatPrincipal,
      nivel_experiencia: nivelExperiencia,
    });

    if (error) {
      setMensaje(`Error: ${error.message}`);
      return;
    }

    router.push("/");
  }

  if (!user) return null;

  return (
    <div style={{ maxWidth: 480, margin: "2rem auto" }}>
      <div className="card">
        <h2 style={{ marginBottom: "0.25rem" }}>Cuéntanos sobre tu juego</h2>
        <p style={{ color: "var(--slate)", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
          Esta información nos ayuda a personalizar tu experiencia. Puedes editarla después desde tu perfil.
        </p>

        <label>Nombre de usuario <span style={{ color: "var(--crimson)" }}>*</span></label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="ej. Kike9706"
        />

        <label>Bankroll actual</label>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <select value={moneda} onChange={(e) => setMoneda(e.target.value)} style={{ width: "auto", flex: "0 0 80px" }}>
            <option value="USD">USD</option>
            <option value="MXN">MXN</option>
          </select>
          <input
            type="number"
            value={bankroll}
            onChange={(e) => setBankroll(e.target.value)}
            placeholder="0"
            style={{ flex: 1 }}
          />
        </div>

        <label>Formato principal</label>
        <select value={formatPrincipal} onChange={(e) => setFormatPrincipal(e.target.value)}>
          <option value="">Selecciona...</option>
          <option value="Cash">Cash</option>
          <option value="MTT">MTT</option>
          <option value="Bounty/Mystery KO">Bounty / Mystery KO</option>
          <option value="Spin & Go">Spin & Go</option>
        </select>

        <label>Stakes en los que juegas (separados por coma)</label>
        <input
          value={stakesPlayed}
          onChange={(e) => setStakesPlayed(e.target.value)}
          placeholder="ej. NL2, NL5"
        />

        <label>Nivel de experiencia</label>
        <select value={nivelExperiencia} onChange={(e) => setNivelExperiencia(e.target.value)}>
          <option value="">Selecciona...</option>
          <option value="Principiante">Principiante</option>
          <option value="Intermedio">Intermedio</option>
          <option value="Avanzado">Avanzado</option>
        </select>

        <button type="button" onClick={guardarPerfil} style={{ width: "100%", marginTop: "0.5rem" }}>
          Entrar a mi cuenta →
        </button>

        {mensaje && (
          <p style={{ marginTop: "1rem", fontSize: "0.9rem", color: "var(--crimson)" }}>
            {mensaje}
          </p>
        )}
      </div>
    </div>
  );
}
