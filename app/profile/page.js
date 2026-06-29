"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabaseClient";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [mensaje, setMensaje] = useState("");

  const [username, setUsername] = useState("");
  const [bankroll, setBankroll] = useState(0);
  const [stakesPlayed, setStakesPlayed] = useState("");
  const [formatPrincipal, setFormatPrincipal] = useState("");
  const [platforms, setPlatforms] = useState("");
  const [horasSemana, setHorasSemana] = useState("");
  const [bankrollObjetivo, setBankrollObjetivo] = useState("");
  const [reglaBuyins, setReglaBuyins] = useState("");
  const [tipoJugador, setTipoJugador] = useState("");
  const [nivelExperiencia, setNivelExperiencia] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [moneda, setMoneda] = useState("USD");

  useEffect(() => {
    cargarPerfil();
  }, []);

  function llenarFormulario(p) {
    setUsername(p?.username || "");
    setBankroll(p?.bankroll || 0);
    setStakesPlayed((p?.stakes_played || []).join(", "));
    setFormatPrincipal(p?.format_principal || "");
    setPlatforms((p?.platforms || []).join(", "));
    setHorasSemana(p?.horas_semana ?? "");
    setBankrollObjetivo(p?.bankroll_objetivo ?? "");
    setReglaBuyins(p?.regla_buyins ?? "");
    setTipoJugador(p?.tipo_jugador || "");
    setNivelExperiencia(p?.nivel_experiencia || "");
    setFechaInicio(p?.fecha_inicio || "");
    setMoneda(p?.moneda || "USD");
  }

  async function cargarPerfil() {
    const { data: authData } = await supabase.auth.getUser();
    if (!authData?.user) {
      window.location.href = "/login";
      return;
    }
    setUser(authData.user);

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    setProfile(profileData);
    llenarFormulario(profileData);

    if (!profileData?.username) setEditMode(true);
  }

  async function guardarPerfil(e) {
    e.preventDefault();
    setMensaje("");

    const stakesArray = stakesPlayed.split(",").map((s) => s.trim()).filter(Boolean);
    const platformsArray = platforms.split(",").map((s) => s.trim()).filter(Boolean);

    const nuevoPerfil = {
      id: user.id,
      username,
      bankroll: Number(bankroll),
      stakes_played: stakesArray,
      format_principal: formatPrincipal,
      platforms: platformsArray,
      horas_semana: horasSemana === "" ? null : Number(horasSemana),
      bankroll_objetivo: bankrollObjetivo === "" ? null : Number(bankrollObjetivo),
      regla_buyins: reglaBuyins === "" ? null : Number(reglaBuyins),
      tipo_jugador: tipoJugador,
      nivel_experiencia: nivelExperiencia,
      fecha_inicio: fechaInicio || null,
      moneda,
    };

    const { error } = await supabase.from("profiles").upsert(nuevoPerfil);

    if (error) {
      setMensaje(`Error: ${error.message}`);
    } else {
      setProfile(nuevoPerfil);
      setMensaje("Perfil guardado.");
      setEditMode(false);
    }
  }

  if (!user) return <p>Cargando...</p>;

  if (!editMode) {
    return (
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <h2>{profile?.username || "Mi Perfil"}</h2>
          <button onClick={() => setEditMode(true)} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)" }}>
            Editar perfil
          </button>
        </div>

        <div className="stat-row" style={{ marginTop: "1rem", marginBottom: "1.5rem" }}>
          <div className="stat-block">
            <span className="stat-label">Bankroll</span>
            <span className="stat-value">{profile?.moneda || "USD"} {profile?.bankroll ?? 0}</span>
          </div>
          {profile?.bankroll_objetivo ? (
            <div className="stat-block">
              <span className="stat-label">Objetivo</span>
              <span className="stat-value">{profile?.moneda || "USD"} {profile.bankroll_objetivo}</span>
            </div>
          ) : null}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", fontSize: "0.95rem" }}>
          <InfoItem label="Formato principal" value={profile?.format_principal} />
          <InfoItem label="Tipo de jugador" value={profile?.tipo_jugador} />
          <InfoItem label="Nivel de experiencia" value={profile?.nivel_experiencia} />
          <InfoItem label="Stakes" value={profile?.stakes_played?.join(", ")} />
          <InfoItem label="Plataformas" value={profile?.platforms?.join(", ")} />
          <InfoItem label="Horas/semana" value={profile?.horas_semana} />
          <InfoItem label="Regla de bankroll" value={profile?.regla_buyins ? `${profile.regla_buyins} buy-ins mínimo` : null} />
          <InfoItem label="Jugando desde" value={profile?.fecha_inicio} />
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>{profile?.username ? "Editar perfil" : "Crea tu perfil"}</h2>
      <form onSubmit={guardarPerfil}>
        <label>Nombre de usuario</label>
        <input value={username} onChange={(e) => setUsername(e.target.value)} />

        <label>Bankroll actual</label>
        <input type="number" value={bankroll} onChange={(e) => setBankroll(e.target.value)} />

        <label>Moneda</label>
        <select value={moneda} onChange={(e) => setMoneda(e.target.value)}>
          <option value="USD">USD</option>
          <option value="MXN">MXN</option>
        </select>

        <label>Stakes en los que juegas (separados por coma, ej: NL2, NL5)</label>
        <input value={stakesPlayed} onChange={(e) => setStakesPlayed(e.target.value)} />

        <label>Formato principal</label>
        <select value={formatPrincipal} onChange={(e) => setFormatPrincipal(e.target.value)}>
          <option value="">Selecciona...</option>
          <option value="Cash">Cash</option>
          <option value="MTT">MTT</option>
          <option value="Bounty/Mystery KO">Bounty / Mystery KO</option>
          <option value="Spin & Go">Spin & Go</option>
        </select>

        <label>Plataformas (separadas por coma, ej: GGPoker, PokerStars)</label>
        <input value={platforms} onChange={(e) => setPlatforms(e.target.value)} />

        <label>Horas de juego promedio por semana</label>
        <input type="number" value={horasSemana} onChange={(e) => setHorasSemana(e.target.value)} />

        <label>Bankroll objetivo</label>
        <input type="number" value={bankrollObjetivo} onChange={(e) => setBankrollObjetivo(e.target.value)} />

        <label>Regla de bankroll (mínimo de buy-ins por stake)</label>
        <input type="number" value={reglaBuyins} onChange={(e) => setReglaBuyins(e.target.value)} />

        <label>Tipo de jugador (auto-declarado)</label>
        <select value={tipoJugador} onChange={(e) => setTipoJugador(e.target.value)}>
          <option value="">Selecciona...</option>
          <option value="TAG">TAG (Tight-Aggressive)</option>
          <option value="LAG">LAG (Loose-Aggressive)</option>
          <option value="Nit">Nit</option>
          <option value="Recreativo">Recreativo</option>
        </select>

        <label>Nivel de experiencia</label>
        <select value={nivelExperiencia} onChange={(e) => setNivelExperiencia(e.target.value)}>
          <option value="">Selecciona...</option>
          <option value="Principiante">Principiante</option>
          <option value="Intermedio">Intermedio</option>
          <option value="Avanzado">Avanzado</option>
        </select>

        <label>Fecha en la que empezaste a jugar</label>
        <input type="date" value={fechaInicio || ""} onChange={(e) => setFechaInicio(e.target.value)} />

        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button type="submit">Guardar perfil</button>
          {profile?.username && (
            <button type="button" onClick={() => { llenarFormulario(profile); setEditMode(false); }} style={{ background: "transparent", color: "var(--cream)", border: "1px solid var(--line)" }}>
              Cancelar
            </button>
          )}
        </div>
      </form>
      {mensaje && <p style={{ marginTop: "1rem" }}>{mensaje}</p>}
    </div>
  );
}

function InfoItem({ label, value }) {
  return (
    <div>
      <span className="stat-label">{label}</span>
      <p style={{ margin: "0.2rem 0 0", color: value ? "var(--cream)" : "var(--slate)" }}>
        {value || "Sin definir"}
      </p>
    </div>
  );
}
